<?php

namespace App\Services\Campaign;

use App\Exceptions\ApiException;
use App\Models\Campaign;
use App\Models\CampaignDocument;
use App\Models\CampaignUpdate;
use App\Models\Donation;
use App\Models\User;
use App\Services\Notification\NotificationService;
use App\Services\Support\CsvExporter;
use App\Services\Support\FileStorage;
use App\Services\Support\TextSearch;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CampaignService
{
    /** Suspend permanen dipisah dari yang sementara, karena tidak bisa diajukan banding lagi. */
    public const HISTORY_PERMANENT = 'permanent';
    public const HISTORY_STATUSES = [
        Campaign::STATUS_SUSPENDED,
        self::HISTORY_PERMANENT,
        Campaign::STATUS_COMPLETED,
        Campaign::STATUS_CLOSED,
    ];

    private const PER_PAGE = 12;
    private const DONATIONS_PER_PAGE = 10;

    public function __construct(
        private FileStorage $files,
        private CampaignQuota $quota,
        private CampaignSuspensionService $suspensions,
        private CsvExporter $csv,
        private NotificationService $notifications,
    ) {
    }

    /** Daftar kampanye publik dengan filter kategori, pencarian, dan unggulan. */
    public function browse(?string $categorySlug, ?string $search, bool $featuredOnly): LengthAwarePaginator
    {
        return Campaign::with([
            'category:id,name,slug,icon',
            'user:id,name,avatar',
            'user.studentProfile:user_id,university,major,verification_status',
        ])
            ->whereIn('status', Campaign::PUBLIC_STATUSES)
            ->when($categorySlug !== null, fn ($query) => $query
                ->whereHas('category', fn ($category) => $category->where('slug', $categorySlug)))
            ->when($search !== null, fn ($query) => TextSearch::apply($query, $search, ['title', 'short_description'], null))
            ->when($featuredOnly, fn ($query) => $query->where('is_featured', true))
            ->orderByDesc('is_featured')
            ->orderByDesc('published_at')
            ->paginate(self::PER_PAGE);
    }

    /** Kampanye yang belum lolos peninjauan dianggap tidak ada bagi selain pemilik dan admin. */
    public function findVisibleBySlug(string $slug, ?User $viewer): Campaign
    {
        $campaign = Campaign::with([
            'category:id,name,slug,icon',
            'user:id,name,avatar',
            'user.studentProfile:user_id,university,faculty,major,verification_status',
            'updates',
            'images:id,campaign_id,path',
        ])->where('slug', $slug)->first();

        $this->ensureVisible($campaign, $viewer);

        return $campaign;
    }

    public function ensureVisible(?Campaign $campaign, ?User $viewer): void
    {
        if (!$campaign || !$campaign->isVisibleTo($viewer)) {
            throw new ApiException('Kampanye tidak ditemukan.', 404);
        }
    }

    /** Donasi lunas, diurutkan dari yang terbaru atau yang terbesar. */
    public function paidDonations(Campaign $campaign, bool $largestFirst): LengthAwarePaginator
    {
        return Donation::with('user:id,name,avatar,hide_name')
            ->where('campaign_id', $campaign->id)
            ->where('status', Donation::STATUS_PAID)
            ->when($largestFirst, fn ($query) => $query->orderByDesc('amount'))
            ->orderByDesc('paid_at')
            ->orderByDesc('id')
            ->paginate(self::DONATIONS_PER_PAGE);
    }

    /**
     * Kampanye milik sendiri untuk kartu dan sidebar; isi lengkapnya lewat manageDetail().
     *
     * @return Collection<int, Campaign>
     */
    public function ownedBy(User $user): Collection
    {
        return Campaign::with([
            'category:id,name,slug',
            'user:id,name,avatar',
            'user.studentProfile:user_id,university,major,verification_status',
            'activeSuspension:id,campaign_id,tag,reason,is_permanent,created_at',
        ])
            ->where('user_id', $user->id)
            ->orderByDesc('created_at')
            ->get();
    }

    /** @param  string[]|null  $statuses  Dari HISTORY_STATUSES; null berarti semua */
    public function historyOf(User $user, ?array $statuses, ?string $search): LengthAwarePaginator
    {
        return $this->history($user, $statuses, $search)
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(self::PER_PAGE);
    }

    /** @param  string[]|null  $statuses */
    public function exportHistoryOf(User $user, ?array $statuses, ?string $search): StreamedResponse
    {
        return $this->csv->download('riwayat-kampanye', $this->history($user, $statuses, $search), CampaignCsvColumns::forOwner());
    }

    /** @param  string[]|null  $statuses */
    private function history(User $user, ?array $statuses, ?string $search): Builder
    {
        $statuses = array_intersect($statuses ?? self::HISTORY_STATUSES, self::HISTORY_STATUSES);
        $permanent = fn ($query) => $query->where('is_permanent', true);

        return Campaign::with([
            'category:id,name,slug',
            'activeSuspension:id,campaign_id,tag,reason,is_permanent,created_at',
        ])
            ->where('user_id', $user->id)
            ->where(fn ($query) => $query
                ->whereIn('status', array_diff($statuses, [Campaign::STATUS_SUSPENDED, self::HISTORY_PERMANENT]))
                ->when(in_array(Campaign::STATUS_SUSPENDED, $statuses, true), fn ($query) => $query->orWhere(fn ($query) => $query
                    ->where('status', Campaign::STATUS_SUSPENDED)
                    ->whereDoesntHave('activeSuspension', $permanent)))
                ->when(in_array(self::HISTORY_PERMANENT, $statuses, true), fn ($query) => $query->orWhere(fn ($query) => $query
                    ->where('status', Campaign::STATUS_SUSPENDED)
                    ->whereHas('activeSuspension', $permanent))))
            ->when($search !== null, fn ($query) => TextSearch::apply($query, $search, ['title', 'category.name']));
    }

    /** Semua yang dibutuhkan halaman kelola satu kampanye. */
    public function manageDetail(Campaign $campaign): Campaign
    {
        $campaign->load([
            'category:id,name,slug',
            'images:id,campaign_id,path',
            'documents' => fn ($query) => $query
                ->select('id', 'campaign_id', 'type', 'title', 'mime_type', 'file_size', 'created_at')
                ->orderByDesc('id'),
            'updates',
            'disbursements' => fn ($query) => $query
                ->select('id', 'campaign_id', 'amount', 'platform_fee', 'bank_name', 'account_holder', 'status', 'proof_path', 'note', 'processed_at', 'created_at')
                ->orderByDesc('id'),
        ]);

        return $campaign
            ->setAttribute('available_balance', $campaign->availableBalance())
            ->setAttribute('suspension_view', $this->suspensions->viewFor($campaign))
            ->unsetRelation('activeSuspension');
    }

    /**
     * @param  array<string, mixed>  $data  Data tervalidasi dari StoreCampaignRequest
     * @param  UploadedFile[]  $documents
     */
    public function create(User $owner, array $data, ?UploadedFile $cover, array $documents, bool $submitForReview): Campaign
    {
        $this->ensureCanAddCampaign($owner->id);

        return DB::transaction(function () use ($owner, $data, $cover, $documents, $submitForReview) {
            $campaign = Campaign::create([
                'user_id' => $owner->id,
                'category_id' => $data['category_id'],
                'title' => $data['title'],
                'slug' => $this->generateSlug($data['title']),
                'short_description' => $data['short_description'],
                'story' => $data['story'],
                'cover_image' => $cover ? $this->storeCover($cover) : null,
                'target_amount' => $data['target_amount'],
                'deadline_at' => $data['deadline_at'],
                'status' => $submitForReview ? Campaign::STATUS_PENDING_REVIEW : Campaign::STATUS_DRAFT,
            ]);
            foreach ($documents as $document) {
                $this->storeDocument($campaign, $document, CampaignDocument::TYPE_SUPPORTING, null);
            }

            return $campaign->load('category:id,name,slug');
        });
    }

    /** @param  array<string, mixed>  $data  Data tervalidasi dari UpdateCampaignRequest */
    public function update(Campaign $campaign, array $data, ?UploadedFile $cover): Campaign
    {
        // Memperpanjang tenggat yang sudah lewat membuat kampanye kembali terhitung aktif
        if (isset($data['deadline_at']) && $campaign->deadline_at->isPast()
            && in_array($campaign->status, Campaign::QUOTA_STATUSES, true)) {
            $this->ensureCanAddCampaign($campaign->user_id);
        }

        // Kampanye yang ditolak otomatis diajukan ulang setelah diperbaiki
        if ($campaign->status === Campaign::STATUS_REJECTED) {
            $this->ensureHasDocument($campaign);
            $data['status'] = Campaign::STATUS_PENDING_REVIEW;
            $data['rejection_reason'] = null;
        }

        if ($cover) {
            $data['cover_image'] = $this->storeCover($cover);
        }

        $oldCover = $campaign->cover_image;
        $campaign->update($data);

        // Sampul lama bisa juga foto galeri, yang tetap dipakai
        if ($cover && !$campaign->images()->where('path', $oldCover)->exists()) {
            $this->files->deletePublic($oldCover);
        }

        return $campaign->fresh();
    }

    public function submitForReview(Campaign $campaign): Campaign
    {
        return DB::transaction(function () use ($campaign) {
            $locked = Campaign::lockForUpdate()->findOrFail($campaign->id);
            if (!in_array($locked->status, Campaign::SUBMITTABLE_STATUSES, true)) {
                throw new ApiException('Hanya kampanye draft atau ditolak yang dapat diajukan ulang.');
            }
            $this->ensureCanAddCampaign($locked->user_id);
            $this->ensureHasDocument($locked);

            $locked->update([
                'status' => Campaign::STATUS_PENDING_REVIEW,
                'rejection_reason' => null,
            ]);

            return $locked->fresh();
        });
    }

    public function addDocument(Campaign $campaign, UploadedFile $file, string $type, ?string $title): CampaignDocument
    {
        return DB::transaction(function () use ($campaign, $file, $type, $title) {
            $locked = $this->lockForDocuments($campaign);
            if ($locked->documents()->count() >= CampaignDocument::MAX_PER_CAMPAIGN) {
                throw new ApiException('Maksimal ' . CampaignDocument::MAX_PER_CAMPAIGN . ' bukti per kampanye. Hapus salah satunya terlebih dahulu.');
            }

            return $this->storeDocument($locked, $file, $type, $title);
        });
    }

    public function deleteDocument(Campaign $campaign, CampaignDocument $document): void
    {
        DB::transaction(function () use ($campaign, $document) {
            $this->lockForDocuments($campaign);
            $document->delete();
            $this->files->deletePrivate($document->file_path);
        });
    }

    /** Bukti adalah dasar keputusan admin, jadi hanya bisa diubah selama kampanye belum diajukan atau ditolak. */
    private function lockForDocuments(Campaign $campaign): Campaign
    {
        $locked = Campaign::lockForUpdate()->findOrFail($campaign->id);
        if (!in_array($locked->status, Campaign::SUBMITTABLE_STATUSES, true)) {
            throw new ApiException('Bukti hanya dapat diubah saat kampanye ditolak atau belum diajukan.', 403);
        }

        return $locked;
    }

    private function ensureHasDocument(Campaign $campaign): void
    {
        if (!$campaign->documents()->exists()) {
            throw new ApiException('Unggah minimal 1 bukti pendukung sebelum mengajukan kampanye.');
        }
    }

    private function storeDocument(Campaign $campaign, UploadedFile $file, string $type, ?string $title): CampaignDocument
    {
        return CampaignDocument::create([
            'campaign_id' => $campaign->id,
            'type' => $type,
            'title' => $title ?? FileStorage::displayName($file),
            'file_path' => $this->files->storePrivate($file, "campaign-documents/{$campaign->id}"),
            'mime_type' => $file->getMimeType(),
            'file_size' => $file->getSize(),
        ]);
    }

    public function editUpdate(CampaignUpdate $update, string $title, string $content): CampaignUpdate
    {
        $update->update(['title' => $title, 'content' => $content]);

        return $update;
    }

    public function deleteUpdate(CampaignUpdate $update): void
    {
        $image = $update->image;
        $update->update(['image' => null]);
        $update->delete();
        $this->files->deletePublic($image);
    }

    public function addUpdate(Campaign $campaign, string $title, string $content, ?UploadedFile $image): CampaignUpdate
    {
        return DB::transaction(function () use ($campaign, $title, $content, $image) {
            $update = CampaignUpdate::create([
                'campaign_id' => $campaign->id,
                'title' => $title,
                'content' => $content,
                'image' => $image ? $this->files->storePublic($image, 'campaigns/updates') : null,
            ]);
            $this->notifications->campaignUpdated($campaign, $update);

            return $update;
        });
    }

    private function ensureCanAddCampaign(int $userId): void
    {
        $this->quota->ensureSlot($userId, 'Batas ' . CampaignQuota::MAX_ACTIVE
            . ' kampanye aktif per akun sudah tercapai. Tunggu salah satunya selesai terlebih dahulu.');
    }

    private function storeCover(UploadedFile $cover): string
    {
        return $this->files->storePublic($cover, 'campaigns/covers');
    }

    private function generateSlug(string $title): string
    {
        // Simbol dan huruf non-Latin bisa memanjang di slug ("@" menjadi "at"); kolomnya 190 karakter
        return Str::limit(Str::slug($title), 180, '') . '-' . Str::lower(Str::random(5));
    }
}
