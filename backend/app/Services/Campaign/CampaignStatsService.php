<?php

namespace App\Services\Campaign;

use App\Models\Campaign;
use App\Models\Donation;
use App\Models\User;
use App\Services\Donation\TierService;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

/** Angka donasi untuk dashboard pengelola kampanye. Hanya donasi lunas yang dihitung. */
class CampaignStatsService
{
    /** Pilihan rentang (hari) beserta jarak antartitik grafiknya. */
    public const RANGES = [7 => 1, 30 => 5, 91 => 7];

    private const TOP_DONORS = 5;

    public function __construct(private TierService $tiers)
    {
    }

    /** @return array<string, mixed> */
    public function summary(Campaign $campaign, int $days): array
    {
        $start = today()->subDays($days - 1);

        return [
            'donations_count' => $this->paid($campaign)->count(),
            'donors_count' => $this->countDonors($this->paid($campaign)),
            'series' => $this->series($campaign, $days),
            'current' => $this->totals($campaign, $start, today()->addDay()),
            'previous' => $this->totals($campaign, $start->copy()->subDays($days), $start),
            'top_donors' => $this->topDonors($campaign),
        ];
    }

    /** @return array{amount: int, donors: int} Total pada [$from, $until) */
    private function totals(Campaign $campaign, CarbonInterface $from, CarbonInterface $until): array
    {
        $paid = $this->paid($campaign)->where('paid_at', '>=', $from)->where('paid_at', '<', $until);

        return ['amount' => (int) (clone $paid)->sum('amount'), 'donors' => $this->countDonors($paid)];
    }

    /**
     * Tiap donasi anonim dihitung sebagai satu orang. Kalau digabung dengan donasi bernama dari akun
     * yang sama, pemilik kampanye bisa menebak siapa donatur anonimnya. Donasi dari pengguna yang
     * menyembunyikan namanya di pengaturan diperlakukan sama.
     */
    private function countDonors(Builder $paid): int
    {
        $named = $this->named(clone $paid);

        return (clone $named)->distinct()->count('user_id') + (clone $paid)->count() - $named->count();
    }

    private function named(Builder $donations): Builder
    {
        return $donations
            ->where('is_anonymous', false)
            ->whereNotIn('user_id', User::withTrashed()->where('hide_name', true)->select('id'));
    }

    /**
     * Jumlah donasi dan orang per titik grafik, dengan bagian anonimnya; periode kosong bernilai 0.
     * Orang dihitung seperti countDonors().
     *
     * @return array<int, array<string, int|string>>
     */
    private function series(Campaign $campaign, int $days): array
    {
        $step = self::RANGES[$days];
        $start = today()->subDays($days - 1);

        $rows = $this->paid($campaign)
            ->where('paid_at', '>=', $start)
            ->join('users', 'users.id', '=', 'donations.user_id')
            ->selectRaw('DATE(paid_at) as day, (is_anonymous OR hide_name) as name_hidden, user_id, SUM(amount) as total, COUNT(*) as donations')
            ->groupByRaw('DATE(paid_at), (is_anonymous OR hide_name), user_id')
            ->toBase()
            ->get()
            ->groupBy('day');

        $series = [];
        for ($offset = 0; $offset < $days; $offset += $step) {
            $bucket = collect(range($offset, $offset + $step - 1))
                ->flatMap(fn (int $day) => $rows->get($start->copy()->addDays($day)->toDateString(), []));
            [$anonymous, $named] = $bucket->partition(fn ($row) => (bool) $row->name_hidden);

            $series[] = [
                'start' => $start->copy()->addDays($offset)->toDateString(),
                'end' => $start->copy()->addDays($offset + $step - 1)->toDateString(),
                'amount' => (int) $bucket->sum('total'),
                'donations' => (int) $bucket->sum('donations'),
                'donors' => $named->unique('user_id')->count() + (int) $anonymous->sum('donations'),
                'anonymous_amount' => (int) $anonymous->sum('total'),
                'anonymous_donors' => (int) $anonymous->sum('donations'),
            ];
        }

        return $series;
    }

    /** Donatur dengan total terbesar; yang namanya disembunyikan tidak ikut. */
    private function topDonors(Campaign $campaign): Collection
    {
        $totals = $this->named($this->paid($campaign))
            ->selectRaw('user_id, SUM(amount) as total, COUNT(*) as donations, MIN(paid_at) as first_paid_at')
            ->groupBy('user_id')
            ->orderByDesc('total')
            ->orderBy('first_paid_at')
            ->limit(self::TOP_DONORS)
            ->toBase()
            ->get();
        $users = User::withTrashed()->whereIn('id', $totals->pluck('user_id'))->get(['id', 'name', 'avatar'])->keyBy('id');
        $tiers = $this->tiers->publicFor($totals->pluck('user_id'));

        return $totals->map(fn ($row) => [
            'user_id' => (int) $row->user_id,
            'name' => $users->get($row->user_id)?->name ?? 'Donatur',
            'avatar' => $users->get($row->user_id)?->avatar,
            'tier' => $tiers->get($row->user_id),
            'total' => (int) $row->total,
            'donations' => (int) $row->donations,
        ]);
    }

    private function paid(Campaign $campaign): Builder
    {
        return Donation::where('campaign_id', $campaign->id)->where('status', Donation::STATUS_PAID);
    }
}
