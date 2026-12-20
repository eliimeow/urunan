<?php

namespace App\Services\Donation;

use App\Models\Donation;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class LeaderboardService
{
    private const LIMIT = 20;

    public function __construct(private TierService $tiers)
    {
    }

    public function allTime(): Collection
    {
        return $this->publicRows(DB::table('v_donor_leaderboard')
            ->where('rank_no', '<=', self::LIMIT)
            ->orderBy('rank_no')
            ->get());
    }

    public function currentMonth(): Collection
    {
        $rows = DB::table('donations as d')
            ->join('users as u', 'u.id', '=', 'd.user_id')
            ->where('d.status', Donation::STATUS_PAID)
            ->where('d.is_anonymous', false)
            ->where('u.hide_from_leaderboard', false)
            ->whereBetween('d.paid_at', [now()->startOfMonth(), now()->endOfMonth()])
            ->groupBy('u.id', 'u.name', 'u.hide_name')
            ->selectRaw('u.id as user_id, u.name as donor_name, u.hide_name, SUM(d.amount) as total_donated, COUNT(*) as donations_count, MAX(d.paid_at) as last_donated_at')
            ->orderByDesc('total_donated')
            ->orderByRaw('MIN(d.paid_at) ASC')
            ->limit(self::LIMIT)
            ->get()
            ->values()
            ->map(function ($row, $index) {
                $row->rank_no = $index + 1;

                return $row;
            });

        return $this->publicRows($rows);
    }

    /**
     * Tier dihitung dari seluruh donasi, bukan hanya yang masuk peringkat periode ini. Nama yang
     * disembunyikan disamarkan; ID dan fotonya juga, karena bisa mengungkap orangnya.
     */
    private function publicRows(Collection $rows): Collection
    {
        $tiers = $this->tiers->publicFor($rows->pluck('user_id'));
        $avatars = User::whereIn('id', $rows->pluck('user_id'))->pluck('avatar', 'id');

        return $rows->map(function ($row) use ($tiers, $avatars) {
            $row->tier = $tiers->get($row->user_id);
            $row->avatar = $avatars->get($row->user_id);
            if ($row->hide_name) {
                $row->user_id = null;
                $row->avatar = null;
                $row->donor_name = Donation::HIDDEN_NAME;
            }
            unset($row->hide_name);

            return $row;
        });
    }
}
