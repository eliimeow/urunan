<?php

namespace App\Services\Campaign;

use App\Models\Campaign;
use App\Models\CampaignReaction;
use App\Models\User;
use Illuminate\Support\Facades\Cache;

/** Jumlah dilihat, suka, dan tidak suka. */
class CampaignEngagementService
{
    private const VIEW_WINDOW_HOURS = 24;

    /** Pengunjung yang sama dihitung satu kali per 24 jam. */
    public function recordView(Campaign $campaign, string $visitor): int
    {
        $key = "campaign-view:{$campaign->id}:" . hash('sha256', $visitor);

        if (Cache::add($key, true, now()->addHours(self::VIEW_WINDOW_HOURS))) {
            // Lewat query dasar agar updated_at kampanye tidak ikut berubah
            Campaign::whereKey($campaign->id)->toBase()->increment('views_count');
        }

        return (int) Campaign::whereKey($campaign->id)->value('views_count');
    }

    /** Tetapkan reaksi pengguna; null menghapusnya. */
    public function react(Campaign $campaign, User $user, ?string $type): void
    {
        if ($type === null) {
            $campaign->reactions()->where('user_id', $user->id)->delete();

            return;
        }

        // Upsert aman bila dua klik datang bersamaan
        CampaignReaction::upsert(
            [['campaign_id' => $campaign->id, 'user_id' => $user->id, 'type' => $type]],
            ['campaign_id', 'user_id'],
            ['type']
        );
    }

    /** @return array{likes_count: int, dislikes_count: int, my_reaction: ?string} */
    public function summary(Campaign $campaign, ?User $viewer): array
    {
        $counts = $campaign->reactions()->toBase()
            ->selectRaw('type, COUNT(*) as total')
            ->groupBy('type')
            ->pluck('total', 'type');

        return [
            'likes_count' => (int) ($counts[CampaignReaction::TYPE_LIKE] ?? 0),
            'dislikes_count' => (int) ($counts[CampaignReaction::TYPE_DISLIKE] ?? 0),
            'my_reaction' => $viewer
                ? $campaign->reactions()->where('user_id', $viewer->id)->value('type')
                : null,
        ];
    }
}
