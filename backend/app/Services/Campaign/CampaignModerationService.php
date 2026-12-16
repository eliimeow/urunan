<?php

namespace App\Services\Campaign;

use App\Models\Campaign;
use App\Models\User;
use App\Services\Support\AuditLogger;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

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

    private const PER_PAGE = 20;

    public function __construct(private AuditLogger $audit)
    {
    }

    public function list(?string $status): LengthAwarePaginator
    {
        return Campaign::with([
            'category:id,name,slug',
            'user:id,name,email',
            'user.studentProfile:user_id,nim,university,verification_status',
            'documents:id,campaign_id,type,title,mime_type,file_size',
        ])
            ->when($status !== null, fn ($query) => $query->where('status', $status))
            ->orderByPriority('status', [
                Campaign::STATUS_PENDING_REVIEW,
                Campaign::STATUS_ACTIVE,
                Campaign::STATUS_DRAFT,
                Campaign::STATUS_REJECTED,
                Campaign::STATUS_COMPLETED,
                Campaign::STATUS_CLOSED,
            ])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(self::PER_PAGE);
    }

    public function review(Campaign $campaign, User $admin, string $action, ?string $rejectionReason): Campaign
    {
        $before = $this->auditSnapshot($campaign);

        $campaign->update(match ($action) {
            self::ACTION_APPROVE => [
                'status' => Campaign::STATUS_ACTIVE,
                'rejection_reason' => null,
                'reviewed_by' => $admin->id,
                'reviewed_at' => now(),
                'published_at' => $campaign->published_at ?? now(),
            ],
            self::ACTION_REJECT => [
                'status' => Campaign::STATUS_REJECTED,
                'rejection_reason' => $rejectionReason,
                'reviewed_by' => $admin->id,
                'reviewed_at' => now(),
            ],
            self::ACTION_CLOSE => ['status' => Campaign::STATUS_CLOSED],
            self::ACTION_TOGGLE_FEATURED => ['is_featured' => !$campaign->is_featured],
        });

        $this->audit->record($admin, "campaign.{$action}", $campaign, $before, $this->auditSnapshot($campaign));

        return $campaign->fresh();
    }

    private function auditSnapshot(Campaign $campaign): array
    {
        return ['status' => $campaign->status, 'is_featured' => $campaign->is_featured];
    }
}
