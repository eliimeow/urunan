<?php

namespace App\Services\Campaign;

use App\Models\Campaign;
use App\Models\Report;
use App\Models\User;
use App\Services\Support\AuditLogger;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class ReportService
{
    private const PER_PAGE = 20;

    public function __construct(private AuditLogger $audit)
    {
    }

    /** @param  array<string, mixed>  $data  Data tervalidasi dari StoreReportRequest */
    public function create(Campaign $campaign, array $data, ?User $reporter): Report
    {
        return Report::create([
            'campaign_id' => $campaign->id,
            'reporter_name' => $data['reporter_name'] ?? $reporter?->name,
            'reporter_email' => $data['reporter_email'] ?? $reporter?->email,
            'reason' => $data['reason'],
            'detail' => $data['detail'] ?? null,
            'status' => Report::STATUS_OPEN,
        ]);
    }

    /** @param  string[]|null  $statuses */
    public function list(?array $statuses = null): LengthAwarePaginator
    {
        return Report::with(['campaign:id,title,slug,status'])
            ->when($statuses !== null, fn ($query) => $query->whereIn('status', $statuses))
            ->orderByPriority('status', [
                Report::STATUS_OPEN,
                Report::STATUS_INVESTIGATING,
                Report::STATUS_RESOLVED,
                Report::STATUS_DISMISSED,
            ])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(self::PER_PAGE);
    }

    public function handle(Report $report, User $admin, string $status): Report
    {
        $oldStatus = $report->status;

        $report->update([
            'status' => $status,
            'handled_by' => $admin->id,
            'handled_at' => now(),
        ]);

        $this->audit->record($admin, "report.{$status}", $report, ['status' => $oldStatus], ['status' => $status]);

        return $report->fresh();
    }
}
