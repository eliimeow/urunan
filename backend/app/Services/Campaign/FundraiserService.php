<?php

namespace App\Services\Campaign;

use App\Exceptions\ApiException;
use App\Models\Campaign;
use App\Models\User;
use App\Services\Donation\TierService;

/** Profil publik penggalang dana. */
class FundraiserService
{
    public function __construct(private TierService $tiers)
    {
    }

    /**
     * Hanya pengguna yang pernah menerbitkan kampanye yang punya profil publik, sehingga
     * identitas donatur tidak bisa dicari lewat ID. Kontak dan NIM tidak disertakan.
     */
    public function profile(User $user): array
    {
        if (!$user->campaigns()->whereNotIn('status', Campaign::HIDDEN_STATUSES)->exists()) {
            throw new ApiException('Profil penggalang dana tidak ditemukan.', 404);
        }

        $campaigns = $user->campaigns()
            ->with([
                'category:id,name,slug,icon',
                'user:id,name,avatar',
                'user.studentProfile:user_id,university,major,verification_status',
            ])
            ->whereIn('status', Campaign::PUBLIC_STATUSES)
            ->orderByDesc('published_at')
            ->get();

        return [
            'fundraiser' => [
                'id' => $user->id,
                'name' => $user->name,
                'avatar' => $user->avatar,
                'tier' => $this->tiers->publicFor(collect([$user->id]))->get($user->id),
                'joined_at' => $user->created_at,
                'student_profile' => $user->studentProfile?->only([
                    'university', 'faculty', 'major', 'verification_status',
                ]),
                'campaigns_count' => $campaigns->count(),
                'total_collected' => $campaigns->sum('collected_amount'),
                'total_donors' => $campaigns->sum('donors_count'),
            ],
            'campaigns' => $campaigns,
        ];
    }
}
