<?php

namespace App\Services\Campaign;

use App\Exceptions\ApiException;
use App\Models\Campaign;

/** Batas jumlah kampanye aktif per akun. */
class CampaignQuota
{
    public const MAX_ACTIVE = 3;

    /**
     * Kampanye yang disuspend tetap dihitung karena bisa aktif kembali sewaktu-waktu.
     * Yang sudah lewat tenggat tidak dihitung karena tidak menerima donasi lagi.
     */
    public function activeCount(int $userId): int
    {
        return Campaign::where('user_id', $userId)
            ->whereIn('status', Campaign::QUOTA_STATUSES)
            ->where('deadline_at', '>', now())
            ->count();
    }

    public function ensureSlot(int $userId, string $message): void
    {
        if ($this->activeCount($userId) >= self::MAX_ACTIVE) {
            throw new ApiException($message, 422, ['code' => 'campaign_limit_reached']);
        }
    }
}
