<?php

namespace App\Services\Support;

use App\Exceptions\ApiException;
use App\Models\SuspensionAppeal;
use Carbon\CarbonInterface;
use Illuminate\Support\Collection;

/** Aturan banding yang berlaku sama untuk suspend akun dan suspend kampanye. */
class AppealRules
{
    /** Jeda sebelum boleh mengajukan banding lagi setelah ditolak. */
    public const COOLDOWN_DAYS = 7;

    /**
     * @param  Collection  $appeals  Seluruh banding pada suspend ini
     * @return array{can_appeal: bool, appeal_block: ?string, appeal_available_at: ?CarbonInterface}
     */
    public function eligibility(bool $isPermanent, Collection $appeals): array
    {
        if ($isPermanent) {
            return $this->result('permanent');
        }
        if ($appeals->contains('status', SuspensionAppeal::STATUS_PENDING)) {
            return $this->result('pending');
        }

        $lastRejected = $appeals->where('status', SuspensionAppeal::STATUS_REJECTED)->max('reviewed_at');
        $availableAt = $lastRejected?->copy()->addDays(self::COOLDOWN_DAYS);

        return $availableAt?->isFuture() ? $this->result('cooldown', $availableAt) : $this->result(null);
    }

    public function ensureCanAppeal(bool $isPermanent, Collection $appeals): void
    {
        $eligibility = $this->eligibility($isPermanent, $appeals);
        if ($eligibility['can_appeal']) {
            return;
        }

        $message = match ($eligibility['appeal_block']) {
            'permanent' => 'Suspend ini permanen, sehingga banding tidak dapat diajukan lagi.',
            'pending' => 'Banding Anda sebelumnya masih menunggu keputusan admin.',
            'cooldown' => 'Banding Anda baru saja ditolak. Anda dapat mengajukan banding lagi pada '
                . $eligibility['appeal_available_at']->timezone(config('app.timezone'))->format('d M Y H:i') . '.',
        };

        throw new ApiException($message, 403, ['appeal_block' => $eligibility['appeal_block']]);
    }

    private function result(?string $block, ?CarbonInterface $availableAt = null): array
    {
        return ['can_appeal' => $block === null, 'appeal_block' => $block, 'appeal_available_at' => $availableAt];
    }
}
