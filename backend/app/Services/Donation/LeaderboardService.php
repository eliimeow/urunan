<?php

namespace App\Services\Donation;

use App\Models\Donation;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class LeaderboardService
{
    private const LIMIT = 20;

    public function allTime(): Collection
    {
        return DB::table('v_donor_leaderboard')
            ->where('rank_no', '<=', self::LIMIT)
            ->orderBy('rank_no')
            ->get();
    }

    public function currentMonth(): Collection
    {
        return DB::table('donations as d')
            ->join('users as u', 'u.id', '=', 'd.user_id')
            ->where('d.status', Donation::STATUS_PAID)
            ->where('d.is_anonymous', false)
            ->whereBetween('d.paid_at', [now()->startOfMonth(), now()->endOfMonth()])
            ->groupBy('u.id', 'u.name')
            ->selectRaw('u.id as user_id, u.name as donor_name, SUM(d.amount) as total_donated, COUNT(*) as donations_count, MAX(d.paid_at) as last_donated_at')
            ->orderByDesc('total_donated')
            ->orderByRaw('MIN(d.paid_at) ASC')
            ->limit(self::LIMIT)
            ->get()
            ->values()
            ->map(function ($row, $index) {
                $row->rank_no = $index + 1;

                return $row;
            });
    }
}
