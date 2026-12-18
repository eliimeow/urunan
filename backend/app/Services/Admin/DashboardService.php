<?php

namespace App\Services\Admin;

use App\Models\AuditLog;
use App\Models\Campaign;
use App\Models\Disbursement;
use App\Models\Donation;
use App\Models\Report;
use App\Models\SuspensionAppeal;
use App\Models\StudentProfile;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class DashboardService
{
    private const AUDIT_LOGS_PER_PAGE = 20;

    /** @return array<string, int> */
    public function stats(): array
    {
        return [
            'pending_students' => StudentProfile::where('verification_status', StudentProfile::STATUS_PENDING)->count(),
            'pending_campaigns' => Campaign::where('status', Campaign::STATUS_PENDING_REVIEW)->count(),
            'active_campaigns' => Campaign::where('status', Campaign::STATUS_ACTIVE)->count(),
            'pending_disbursements' => Disbursement::where('status', Disbursement::STATUS_PENDING)->count(),
            'open_reports' => Report::whereIn('status', [Report::STATUS_OPEN, Report::STATUS_INVESTIGATING])->count(),
            'pending_appeals' => SuspensionAppeal::where('status', SuspensionAppeal::STATUS_PENDING)->count(),
            'total_donations_paid' => (int) Donation::where('status', Donation::STATUS_PAID)->sum('amount'),
        ];
    }

    public function auditLogs(): LengthAwarePaginator
    {
        return AuditLog::with('user:id,name,email,role')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(self::AUDIT_LOGS_PER_PAGE);
    }
}
