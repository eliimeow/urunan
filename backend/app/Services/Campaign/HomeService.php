<?php

namespace App\Services\Campaign;

use App\Models\Campaign;
use App\Models\Donation;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;

/** Ringkasan untuk beranda publik. */
class HomeService
{
    private const SPOTLIGHT_LIMIT = 4;
    private const RECENT_DONATIONS_LIMIT = 10;

    /** @return array<string, int> */
    public function stats(): array
    {
        $paid = Donation::where('status', Donation::STATUS_PAID);

        return [
            'total_raised' => (int) (clone $paid)->sum('amount'),
            'donors_count' => (clone $paid)->distinct()->count('user_id'),
            'donations_count' => (clone $paid)->count(),
            'active_campaigns' => $this->openCampaigns()->count(),
        ];
    }

    /**
     * Kampanye yang masih menerima donasi: unggulan dulu, lalu yang paling dekat tenggatnya.
     *
     * @return Collection<int, Campaign>
     */
    public function spotlight(): Collection
    {
        return $this->openCampaigns()
            ->with([
                'category:id,name,slug,icon',
                'user:id,name,avatar',
                'user.studentProfile:user_id,university,major,verification_status',
            ])
            ->orderByDesc('is_featured')
            ->orderBy('deadline_at')
            ->limit(self::SPOTLIGHT_LIMIT)
            ->get();
    }

    /**
     * Donasi lunas terbaru pada kampanye yang tampil di publik.
     *
     * @return Collection<int, Donation>
     */
    public function recentDonations(): Collection
    {
        return Donation::with(['user:id,name', 'campaign:id,title,slug'])
            ->where('status', Donation::STATUS_PAID)
            ->whereHas('campaign', fn ($query) => $query->whereIn('status', Campaign::PUBLIC_STATUSES))
            ->orderByDesc('paid_at')
            ->orderByDesc('id')
            ->limit(self::RECENT_DONATIONS_LIMIT)
            ->get();
    }

    private function openCampaigns(): Builder
    {
        return Campaign::where('status', Campaign::STATUS_ACTIVE)->where('deadline_at', '>', now());
    }
}
