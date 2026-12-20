<?php

namespace App\Services\Donation;

use App\Exceptions\ApiException;
use App\Models\Donation;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

/**
 * Kartu ucapan untuk donasi lunas. Isinya selalu dibaca dari donasinya, tidak disimpan sendiri, jadi
 * kartunya ikut hilang bila donasinya direfund.
 */
class ThankYouCardService
{
    private const PER_PAGE = 9;

    public function __construct(private TierService $tiers)
    {
    }

    public function listFor(User $user): LengthAwarePaginator
    {
        $tier = $this->tierOf($user);

        return $user->donations()
            ->with($this->campaignRelation())
            ->where('status', Donation::STATUS_PAID)
            ->orderByDesc('paid_at')
            ->orderByDesc('id')
            ->paginate(self::PER_PAGE)
            ->through(fn (Donation $donation) => $this->card($donation, $user, $tier));
    }

    /** @return array<string, mixed> */
    public function forDonation(Donation $donation): array
    {
        if ($donation->status !== Donation::STATUS_PAID) {
            throw new ApiException('Thank You Card hanya tersedia untuk donasi yang berhasil.', 404);
        }

        return $this->card($donation->load($this->campaignRelation()), $donation->user, $this->tierOf($donation->user));
    }

    /** @param  array<string, mixed>|null  $tier */
    private function card(Donation $donation, User $donor, ?array $tier): array
    {
        $campaign = $donation->campaign;

        return [
            'id' => $donation->id,
            'order_id' => $donation->order_id,
            'donor_name' => $donor->name,
            'is_name_hidden' => $donation->is_anonymous || $donor->hide_name,
            'amount' => $donation->amount,
            'paid_at' => $donation->paid_at,
            'tier' => $tier,
            'campaign' => [
                'title' => $campaign->title,
                // Hanya diisi bila halamannya bisa dibuka orang lain, karena dipakai untuk tautan yang dibagikan
                'slug' => !$campaign->trashed() && $campaign->isVisibleTo(null) ? $campaign->slug : null,
                'category_icon' => $campaign->category?->icon,
            ],
        ];
    }

    /** Null bila disembunyikan di pengaturan privasi, karena kartunya dibuat untuk dibagikan. */
    private function tierOf(User $user): ?array
    {
        return $user->hide_tier ? null : $this->tiers->progressOf($user)['tier'];
    }

    /** Kampanye yang sudah dihapus tetap disebut di kartu donatur yang pernah membantunya. */
    private function campaignRelation(): array
    {
        return ['campaign' => fn ($query) => $query->withTrashed()->with('category:id,icon')];
    }
}
