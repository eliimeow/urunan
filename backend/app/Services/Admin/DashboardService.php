<?php

namespace App\Services\Admin;

use App\Models\Campaign;
use App\Models\CampaignAppeal;
use App\Models\Disbursement;
use App\Models\Donation;
use App\Models\Report;
use App\Models\SuspensionAppeal;
use App\Models\StudentProfile;

class DashboardService
{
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
            'pending_campaign_appeals' => CampaignAppeal::where('status', SuspensionAppeal::STATUS_PENDING)->count(),
            'total_donations_paid' => (int) Donation::where('status', Donation::STATUS_PAID)->sum('amount'),
        ];
    }
}
