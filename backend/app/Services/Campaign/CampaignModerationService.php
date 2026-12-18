<?php

namespace App\Services\Campaign;

use App\Exceptions\ApiException;
use App\Models\Campaign;
use App\Models\User;
use App\Services\Support\AuditLogger;
use App\Services\Support\CsvExporter;
use App\Services\Support\TextSearch;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CampaignModerationService
{
    public const ACTION_APPROVE = 'approve';
    public const ACTION_REJECT = 'reject';
    public const ACTION_COMPLETE = 'complete';
    public const ACTION_TOGGLE_FEATURED = 'toggle_featured';

    public const ACTIONS = [
        self::ACTION_APPROVE,
        self::ACTION_REJECT,
        self::ACTION_COMPLETE,
        self::ACTION_TOGGLE_FEATURED,
    ];

    /** Jenis suspend untuk filter: masih bisa banding, atau sudah permanen. */
    public const SUSPENSION_TEMPORARY = 'temporary';
    public const SUSPENSION_PERMANENT = 'permanent';
    public const SUSPENSION_TYPES = [self::SUSPENSION_TEMPORARY, self::SUSPENSION_PERMANENT];

    /** Status asal yang sah untuk tiap aksi. */
    private const REQUIRED_STATUS = [
        self::ACTION_APPROVE => [Campaign::STATUS_PENDING_REVIEW],
        self::ACTION_REJECT => [Campaign::STATUS_PENDING_REVIEW],
        // Kampanye selesai tampil di publik, jadi yang disuspend harus di-unsuspend dulu
        self::ACTION_COMPLETE => [Campaign::STATUS_ACTIVE],
        self::ACTION_TOGGLE_FEATURED => [Campaign::STATUS_ACTIVE],
    ];

    private const PER_PAGE = 20;

    public function __construct(
        private AuditLogger $audit,
        private CampaignQuota $quota,
        private CsvExporter $csv,
    ) {
    }

    /**
     * @param  string[]|null  $statuses
     * @param  array{q?: ?string, category_id?: ?int, tag?: ?string, suspension?: ?string}  $filters
     */
    public function list(?array $statuses, array $filters = []): LengthAwarePaginator
    {
        return $this->query($statuses, $filters)
            ->orderByPriority('status', [
                Campaign::STATUS_PENDING_REVIEW,
                Campaign::STATUS_ACTIVE,
                Campaign::STATUS_SUSPENDED,
                Campaign::STATUS_DRAFT,
                Campaign::STATUS_REJECTED,
                Campaign::STATUS_COMPLETED,
                Campaign::STATUS_CLOSED,
            ])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(self::PER_PAGE);
    }

    /**
     * @param  string[]|null  $statuses
     * @param  array{q?: ?string, category_id?: ?int, tag?: ?string, suspension?: ?string}  $filters
     */
    public function export(?array $statuses, array $filters = []): StreamedResponse
    {
        return $this->csv->download('kampanye', $this->query($statuses, $filters), [
            'ID' => fn (Campaign $row) => $row->id,
            'Judul' => fn (Campaign $row) => $row->title,
            'Kategori' => fn (Campaign $row) => $row->category?->name,
            'Pemilik' => fn (Campaign $row) => $row->user?->name,
            'Email Pemilik' => fn (Campaign $row) => $row->user?->email,
            'Universitas' => fn (Campaign $row) => $row->user?->studentProfile?->university,
            'Target' => fn (Campaign $row) => $row->target_amount,
            'Terkumpul' => fn (Campaign $row) => $row->collected_amount,
            'Jumlah Donatur' => fn (Campaign $row) => $row->donors_count,
            'Status' => fn (Campaign $row) => $row->status,
            'Mendesak' => fn (Campaign $row) => $row->is_featured,
            'Alasan Penolakan' => fn (Campaign $row) => $row->rejection_reason,
            'Tag Suspend' => fn (Campaign $row) => $row->activeSuspension?->tag,
            'Suspend Permanen' => fn (Campaign $row) => $row->activeSuspension?->is_permanent,
            'Alasan Suspend' => fn (Campaign $row) => $row->activeSuspension?->reason,
            'Tenggat' => fn (Campaign $row) => $row->deadline_at,
            'Dibuat' => fn (Campaign $row) => $row->created_at,
            'Dipublikasikan' => fn (Campaign $row) => $row->published_at,
        ]);
    }

    /**
     * Status yang benar-benar dipakai kampanye saat ini, untuk pilihan filter.
     *
     * @return Collection<int, string>
     */
    public function usedStatuses(): Collection
    {
        return Campaign::distinct()->orderBy('status')->pluck('status');
    }

    /** @param  string[]|null  $statuses */
    private function query(?array $statuses, array $filters): Builder
    {
        $search = $filters['q'] ?? null;

        return Campaign::with([
            'category:id,name,slug',
            'user:id,name,email',
            'user.studentProfile:user_id,nim,university,verification_status',
            'documents:id,campaign_id,type,title,mime_type,file_size',
            'activeSuspension.admin:id,name',
        ])
            ->when($statuses !== null, fn ($query) => $query->whereIn('status', $statuses))
            ->when($filters['category_id'] ?? null, fn ($query, $id) => $query->where('category_id', $id))
            ->when($filters['tag'] ?? null, fn ($query, $tag) => $query
                ->whereHas('activeSuspension', fn ($q) => $q->where('tag', $tag)))
            ->when($filters['suspension'] ?? null, fn ($query, $type) => $query
                ->whereHas('activeSuspension', fn ($q) => $q->where('is_permanent', $type === self::SUSPENSION_PERMANENT)))
            ->when($search !== null, fn ($query) => TextSearch::apply($query, $search, [
                'title',
                'user.name',
                'user.email',
            ]));
    }

    /** Semua yang perlu dilihat admin saat meninjau satu kampanye. */
    public function detail(Campaign $campaign): Campaign
    {
        return $campaign->load([
            'category:id,name,slug',
            'user:id,name,email,phone,avatar',
            'user.studentProfile:user_id,nim,university,faculty,major,verification_status',
            'images:id,campaign_id,path',
            'documents:id,campaign_id,type,title,mime_type,file_size,created_at',
            'updates',
            'reviewer:id,name',
            'activeSuspension.admin:id,name',
        ]);
    }

    public function review(Campaign $campaign, User $admin, string $action, ?string $rejectionReason): Campaign
    {
        return DB::transaction(function () use ($campaign, $admin, $action, $rejectionReason) {
            if ($action === self::ACTION_APPROVE) {
                User::withTrashed()->lockForUpdate()->findOrFail($campaign->user_id);
            }

            $locked = Campaign::lockForUpdate()->findOrFail($campaign->id);
            if (!in_array($locked->status, self::REQUIRED_STATUS[$action], true)) {
                throw new ApiException('Aksi ini tidak berlaku untuk status kampanye saat ini. Muat ulang daftar.', 409);
            }
            if ($action === self::ACTION_APPROVE) {
                // Akun pemilik sudah dikunci di atas, jadi dua kampanye tidak bisa lolos bersamaan
                $this->quota->ensureSlot($locked->user_id, 'Pemilik kampanye ini sudah punya '
                    . CampaignQuota::MAX_ACTIVE . ' kampanye aktif. Setujui setelah salah satunya selesai.');
            }
            $before = $this->auditSnapshot($locked);

            $locked->update(match ($action) {
                self::ACTION_APPROVE => [
                    'status' => Campaign::STATUS_ACTIVE,
                    'rejection_reason' => null,
                    'reviewed_by' => $admin->id,
                    'reviewed_at' => now(),
                    'published_at' => $locked->published_at ?? now(),
                ],
                self::ACTION_REJECT => [
                    'status' => Campaign::STATUS_REJECTED,
                    'rejection_reason' => $rejectionReason,
                    'reviewed_by' => $admin->id,
                    'reviewed_at' => now(),
                ],
                self::ACTION_COMPLETE => ['status' => Campaign::STATUS_COMPLETED],
                self::ACTION_TOGGLE_FEATURED => ['is_featured' => !$locked->is_featured],
            });

            $this->audit->record($admin, "campaign.{$action}", $locked, $before, $this->auditSnapshot($locked));

            return $locked->fresh();
        });
    }

    private function auditSnapshot(Campaign $campaign): array
    {
        return ['status' => $campaign->status, 'is_featured' => $campaign->is_featured];
    }
}
