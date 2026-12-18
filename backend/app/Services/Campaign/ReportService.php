<?php

namespace App\Services\Campaign;

use App\Models\Campaign;
use App\Models\Report;
use App\Models\User;
use App\Services\Support\AuditLogger;
use App\Services\Support\CsvExporter;
use App\Services\Support\TextSearch;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportService
{
    private const PER_PAGE = 20;

    public function __construct(private AuditLogger $audit, private CsvExporter $csv)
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
    public function list(?array $statuses, ?string $reason = null, ?string $search = null): LengthAwarePaginator
    {
        return $this->query($statuses, $reason, $search)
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

    /** @param  string[]|null  $statuses */
    public function export(?array $statuses, ?string $reason = null, ?string $search = null): StreamedResponse
    {
        return $this->csv->download('laporan', $this->query($statuses, $reason, $search), [
            'ID' => fn (Report $row) => $row->id,
            'Kampanye' => fn (Report $row) => $row->campaign?->title,
            'Status Kampanye' => fn (Report $row) => $row->campaign?->status,
            'Alasan' => fn (Report $row) => $row->reason,
            'Detail' => fn (Report $row) => $row->detail,
            'Pelapor' => fn (Report $row) => $row->reporter_name,
            'Email Pelapor' => fn (Report $row) => $row->reporter_email,
            'Status' => fn (Report $row) => $row->status,
            'Dilaporkan' => fn (Report $row) => $row->created_at,
            'Ditangani' => fn (Report $row) => $row->handled_at,
        ]);
    }

    /** @param  string[]|null  $statuses */
    private function query(?array $statuses, ?string $reason, ?string $search): Builder
    {
        return Report::with(['campaign:id,title,slug,status'])
            ->when($statuses !== null, fn ($query) => $query->whereIn('status', $statuses))
            ->when($reason !== null, fn ($query) => $query->where('reason', $reason))
            ->when($search !== null, fn ($query) => TextSearch::apply($query, $search, [
                'detail',
                'reporter_name',
                'reporter_email',
                'campaign.title',
            ]));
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
