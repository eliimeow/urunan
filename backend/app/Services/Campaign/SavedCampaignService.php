<?php

namespace App\Services\Campaign;

use App\Models\Campaign;
use App\Models\CampaignSave;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class SavedCampaignService
{
    private const PER_PAGE = 12;

    public function setSaved(Campaign $campaign, User $user, bool $saved): void
    {
        if (!$saved) {
            CampaignSave::where('campaign_id', $campaign->id)->where('user_id', $user->id)->delete();

            return;
        }

        // Aman bila dua klik datang bersamaan
        CampaignSave::insertOrIgnore(['campaign_id' => $campaign->id, 'user_id' => $user->id, 'created_at' => now()]);
    }

    public function isSaved(Campaign $campaign, ?User $user): bool
    {
        return $user !== null && CampaignSave::where('campaign_id', $campaign->id)->where('user_id', $user->id)->exists();
    }

    /** Yang terakhir disimpan dulu. Kampanye yang sedang disembunyikan muncul lagi setelah tampil kembali. */
    public function listFor(User $user): LengthAwarePaginator
    {
        return Campaign::with([
            'category:id,name,slug,icon',
            'user:id,name,avatar',
            'user.studentProfile:user_id,university,major,verification_status',
        ])
            ->join('campaign_saves', 'campaign_saves.campaign_id', '=', 'campaigns.id')
            ->where('campaign_saves.user_id', $user->id)
            ->whereIn('campaigns.status', Campaign::PUBLIC_STATUSES)
            ->orderByDesc('campaign_saves.id')
            ->select('campaigns.*')
            ->paginate(self::PER_PAGE);
    }
}
