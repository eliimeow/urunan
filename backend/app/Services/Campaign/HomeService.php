<?php

namespace App\Services\Campaign;

use App\Models\Campaign;
use App\Models\Donation;
use App\Models\WebSetting;
use App\Services\WebConfig\WebSettingStore;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;

/** Ringkasan untuk beranda publik. */
class HomeService
{
    private const RECENT_DONATIONS_LIMIT = 10;

    public const MARQUEE_SORTS = ['latest', 'highest', 'random'];

    /** Panjang periode dalam hari; null berarti sepanjang masa. */
    public const MARQUEE_PERIOD_DAYS = ['all' => null, 'month' => 30, 'week' => 7, 'day' => 1];

    public function __construct(private WebSettingStore $settings)
    {
    }

    /** @return array<string, int> */
    public function stats(): array
    {
        $paid = Donation::where('status', Donation::STATUS_PAID);

        return [
            'total_raised' => (int) (clone $paid)->sum('amount'),
            'donors_count' => (clone $paid)->distinct()->count('user_id'),
            'donations_count' => (clone $paid)->count(),
            'active_campaigns' => Campaign::open()->count(),
        ];
    }

    /**
     * Donasi lunas terbaru pada kampanye yang tampil di publik.
     *
     * @return Collection<int, Donation>
     */
    public function recentDonations(): Collection
    {
        return $this->latestFirst($this->publicDonations())->limit(self::RECENT_DONATIONS_LIMIT)->get();
    }

    /**
     * Donasi untuk pita berjalan, dipilih sesuai Konfigurasi Web; null bila dinonaktifkan.
     *
     * @return array{speed: string, donations: Collection<int, Donation>}|null
     */
    public function marquee(): ?array
    {
        $settings = $this->settings->get(WebSetting::MARQUEE);
        if (!$settings['is_active']) {
            return null;
        }

        $days = self::MARQUEE_PERIOD_DAYS[$settings['period']];
        $query = $this->publicDonations()
            ->when($days !== null, fn ($query) => $query->where('paid_at', '>=', now()->subDays($days)));

        $sorted = match ($settings['sort']) {
            'highest' => $this->latestFirst($query->orderByDesc('amount')),
            'random' => $query->inRandomOrder(),
            default => $this->latestFirst($query),
        };

        return ['speed' => $settings['speed'], 'donations' => $sorted->limit($settings['limit'])->get()];
    }

    private function publicDonations(): Builder
    {
        return Donation::with(['user:id,name,avatar,hide_name', 'campaign:id,title,slug'])
            ->where('status', Donation::STATUS_PAID)
            ->whereHas('campaign', fn ($query) => $query->whereIn('status', Campaign::PUBLIC_STATUSES));
    }

    private function latestFirst(Builder $query): Builder
    {
        return $query->orderByDesc('paid_at')->orderByDesc('id');
    }
}
