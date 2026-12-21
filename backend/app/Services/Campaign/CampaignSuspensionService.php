<?php

namespace App\Services\Campaign;

use App\Exceptions\ApiException;
use App\Models\Campaign;
use App\Models\CampaignAppeal;
use App\Models\CampaignSuspension;
use App\Models\SuspensionAppeal;
use App\Models\User;
use App\Services\Support\AppealAttachments;
use App\Services\Support\AppealRules;
use App\Services\Support\AuditLogger;
use App\Services\Support\CsvExporter;
use App\Services\Support\TextSearch;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** Penangguhan sementara kampanye oleh admin, beserta banding dari pemiliknya. */
class CampaignSuspensionService
{
    private const PER_PAGE = 15;
    private const APPEAL_RELATIONS = [
        'user:id,name,email,role',
        'suspension.admin:id,name',
        'suspension.campaign:id,title,slug,status',
        'reviewer:id,name',
    ];

    public function __construct(
        private AuditLogger $audit,
        private AppealRules $rules,
        private AppealAttachments $attachments,
        private CsvExporter $csv,
    ) {
    }

    public function suspend(Campaign $campaign, User $admin, string $tag, string $reason): CampaignSuspension
    {
        return DB::transaction(function () use ($campaign, $admin, $tag, $reason) {
            $locked = Campaign::lockForUpdate()->findOrFail($campaign->id);
            if ($locked->status !== Campaign::STATUS_ACTIVE) {
                throw new ApiException('Hanya kampanye aktif yang dapat disuspend.', 409);
            }

            $suspension = CampaignSuspension::create([
                'campaign_id' => $locked->id,
                'suspended_by' => $admin->id,
                'tag' => $tag,
                'reason' => $reason,
            ]);
            $locked->update(['status' => Campaign::STATUS_SUSPENDED]);

            $this->audit->record($admin, 'campaign.suspend', $locked, ['status' => Campaign::STATUS_ACTIVE], [
                'status' => Campaign::STATUS_SUSPENDED,
                'tag' => $tag,
                'reason' => $reason,
            ]);

            return $suspension->load('admin:id,name');
        });
    }

    /** Aktifkan kembali kampanye. Banding yang masih menunggu otomatis dianggap disetujui. */
    public function lift(Campaign $campaign, User $admin, ?string $note = null): void
    {
        DB::transaction(function () use ($campaign, $admin, $note) {
            $locked = Campaign::lockForUpdate()->findOrFail($campaign->id);
            $suspension = $locked->activeSuspension()->first();
            if ($locked->status !== Campaign::STATUS_SUSPENDED || !$suspension) {
                throw new ApiException('Kampanye ini tidak sedang disuspend.', 409);
            }

            $suspension->update(['lifted_at' => now(), 'lifted_by' => $admin->id]);
            $suspension->appeals()->where('status', SuspensionAppeal::STATUS_PENDING)->update([
                'status' => SuspensionAppeal::STATUS_APPROVED,
                'admin_response' => $note ?: 'Kampanye diaktifkan kembali oleh admin.',
                'reviewed_by' => $admin->id,
                'reviewed_at' => now(),
            ]);
            $locked->update(['status' => Campaign::STATUS_ACTIVE]);

            $this->audit->record(
                $admin,
                'campaign.unsuspend',
                $locked,
                ['status' => Campaign::STATUS_SUSPENDED],
                ['status' => Campaign::STATUS_ACTIVE]
            );
        });
    }

    /**
     * Yang dilihat pemilik: alasan, tag, admin pelaku, riwayat banding, dan boleh tidaknya banding sekarang.
     *
     * @return array<string, mixed>|null  Null bila kampanye tidak sedang disuspend
     */
    public function viewFor(Campaign $campaign): ?array
    {
        $campaign->loadMissing(['activeSuspension.admin:id,name', 'activeSuspension.appeals']);
        $suspension = $campaign->activeSuspension;
        if (!$suspension) {
            return null;
        }

        return [
            'suspension' => [
                'tag' => $suspension->tag,
                'reason' => $suspension->reason,
                'is_permanent' => $suspension->is_permanent,
                'suspended_at' => $suspension->created_at,
                'suspended_by' => $suspension->admin?->name,
            ],
            'appeals' => $suspension->appeals
                ->map(fn (CampaignAppeal $appeal) => $appeal->only(['id', 'message', 'attachments', 'status', 'admin_response', 'reviewed_at', 'created_at']))
                ->values(),
        ] + $this->rules->eligibility($suspension->is_permanent, $suspension->appeals);
    }

    /** @param  UploadedFile[]  $files */
    public function submitAppeal(Campaign $campaign, User $owner, string $message, array $files): CampaignAppeal
    {
        return DB::transaction(function () use ($campaign, $owner, $message, $files) {
            $suspension = $campaign->activeSuspension()->lockForUpdate()->first();
            if (!$suspension) {
                throw new ApiException('Kampanye ini tidak sedang disuspend.', 409);
            }
            $this->rules->ensureCanAppeal($suspension->is_permanent, $suspension->appeals()->get());

            return CampaignAppeal::create([
                'suspension_id' => $suspension->id,
                'user_id' => $owner->id,
                'message' => $message,
                'attachments' => $this->attachments->store($files),
                'status' => SuspensionAppeal::STATUS_PENDING,
            ]);
        });
    }

    /** Tarik banding yang belum diproses. */
    public function withdrawAppeal(Campaign $campaign): void
    {
        DB::transaction(function () use ($campaign) {
            $appeal = $campaign->activeSuspension()->first()
                ?->appeals()->where('status', SuspensionAppeal::STATUS_PENDING)->lockForUpdate()->first();
            if (!$appeal) {
                throw new ApiException('Banding tidak ditemukan atau sudah diproses.', 404);
            }

            $this->attachments->deleteWithAppeal($appeal);
        });
    }

    /** @param  string[]|null  $statuses */
    public function listAppeals(?array $statuses, ?string $tag = null, ?string $search = null): LengthAwarePaginator
    {
        return $this->appealQuery($statuses, $tag, $search)
            ->orderByPriority('status', [SuspensionAppeal::STATUS_PENDING])
            ->orderByDesc('id')
            ->paginate(self::PER_PAGE);
    }

    /** @param  string[]|null  $statuses */
    public function exportAppeals(?array $statuses, ?string $tag = null, ?string $search = null): StreamedResponse
    {
        return $this->csv->download('banding-kampanye', $this->appealQuery($statuses, $tag, $search), [
            'ID' => fn (CampaignAppeal $row) => $row->id,
            'Kampanye' => fn (CampaignAppeal $row) => $row->suspension?->campaign?->title,
            'Pemilik' => fn (CampaignAppeal $row) => $row->user?->name,
            'Email Pemilik' => fn (CampaignAppeal $row) => $row->user?->email,
            'Tag Suspend' => fn (CampaignAppeal $row) => $row->suspension?->tag,
            'Alasan Suspend' => fn (CampaignAppeal $row) => $row->suspension?->reason,
            'Permanen' => fn (CampaignAppeal $row) => $row->suspension?->is_permanent,
            'Disuspend Oleh' => fn (CampaignAppeal $row) => $row->suspension?->admin?->name,
            'Pesan Banding' => fn (CampaignAppeal $row) => $row->message,
            'Status' => fn (CampaignAppeal $row) => $row->status,
            'Tanggapan Admin' => fn (CampaignAppeal $row) => $row->admin_response,
            'Diputuskan Oleh' => fn (CampaignAppeal $row) => $row->reviewer?->name,
            'Diajukan' => fn (CampaignAppeal $row) => $row->created_at,
            'Diputuskan' => fn (CampaignAppeal $row) => $row->reviewed_at,
        ]);
    }

    /** @param  string[]|null  $statuses */
    private function appealQuery(?array $statuses, ?string $tag, ?string $search): Builder
    {
        return CampaignAppeal::with(self::APPEAL_RELATIONS)
            ->when($statuses !== null, fn ($query) => $query->whereIn('status', $statuses))
            ->when($tag !== null, fn ($query) => $query->whereHas('suspension', fn ($q) => $q->where('tag', $tag)))
            ->when($search !== null, fn ($query) => TextSearch::apply($query, $search, [
                'message',
                'user.name',
                'user.email',
                'suspension.reason',
                'suspension.campaign.title',
            ]));
    }

    public function reviewAppeal(CampaignAppeal $appeal, User $admin, string $action, ?string $response): CampaignAppeal
    {
        return DB::transaction(function () use ($appeal, $admin, $action, $response) {
            // Urutan kunci selalu kampanye lalu banding, sama dengan lift(), agar tidak deadlock
            $campaign = Campaign::lockForUpdate()->findOrFail($appeal->suspension->campaign_id);
            $locked = CampaignAppeal::lockForUpdate()->findOrFail($appeal->id);
            if ($locked->status !== SuspensionAppeal::STATUS_PENDING) {
                throw new ApiException('Banding ini sudah diproses.', 409);
            }

            if ($action === SuspensionAppeal::ACTION_APPROVE) {
                $this->lift($campaign, $admin, $response);
            } else {
                $permanent = $action === SuspensionAppeal::ACTION_PERMANENT;
                $locked->update([
                    'status' => $permanent ? SuspensionAppeal::STATUS_PERMANENT : SuspensionAppeal::STATUS_REJECTED,
                    'admin_response' => $response,
                    'reviewed_by' => $admin->id,
                    'reviewed_at' => now(),
                ]);
                if ($permanent) {
                    $locked->suspension->update(['is_permanent' => true]);
                }
            }

            $reviewed = $locked->fresh(self::APPEAL_RELATIONS);
            $this->audit->record(
                $admin,
                "campaign_appeal.{$action}",
                $reviewed,
                ['status' => SuspensionAppeal::STATUS_PENDING],
                ['status' => $reviewed->status, 'admin_response' => $reviewed->admin_response]
            );

            return $reviewed;
        });
    }
}
