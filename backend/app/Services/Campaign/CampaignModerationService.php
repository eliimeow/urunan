<?php

namespace App\Services\Campaign;

use App\Exceptions\ApiException;
use App\Models\Campaign;
use App\Models\User;
use App\Services\Support\AuditLogger;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

class CampaignModerationService
{
    public const ACTION_APPROVE = 'approve';
    public const ACTION_REJECT = 'reject';
    public const ACTION_CLOSE = 'close';
    public const ACTION_TOGGLE_FEATURED = 'toggle_featured';

    public const ACTIONS = [
        self::ACTION_APPROVE,
        self::ACTION_REJECT,
        self::ACTION_CLOSE,
        self::ACTION_TOGGLE_FEATURED,
    ];

    /** Status asal yang sah untuk tiap aksi. */
    private const REQUIRED_STATUS = [
        self::ACTION_APPROVE => [Campaign::STATUS_PENDING_REVIEW],
        self::ACTION_REJECT => [Campaign::STATUS_PENDING_REVIEW],
        self::ACTION_CLOSE => [Campaign::STATUS_ACTIVE, Campaign::STATUS_SUSPENDED],
        self::ACTION_TOGGLE_FEATURED => [Campaign::STATUS_ACTIVE],
    ];

    private const PER_PAGE = 20;

    public function __construct(
        private AuditLogger $audit,
        private CampaignQuota $quota,
        private CampaignSuspensionService $suspensions,
    ) {
    }

    /** @param  string[]|null  $statuses */
    public function list(?array $statuses): LengthAwarePaginator
    {
        return Campaign::with([
            'category:id,name,slug',
            'user:id,name,email',
            'user.studentProfile:user_id,nim,university,verification_status',
            'documents:id,campaign_id,type,title,mime_type,file_size',
            'activeSuspension.admin:id,name',
        ])
            ->when($statuses !== null, fn ($query) => $query->whereIn('status', $statuses))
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
                    . CampaignQuota::MAX_ACTIVE . ' kampanye aktif. Setujui setelah salah satunya selesai atau ditutup.');
            }
            if ($action === self::ACTION_CLOSE) {
                $this->suspensions->endOnClose($locked, $admin);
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
                self::ACTION_CLOSE => ['status' => Campaign::STATUS_CLOSED],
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
