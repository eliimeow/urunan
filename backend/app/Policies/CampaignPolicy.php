<?php

namespace App\Policies;

use App\Models\Campaign;
use App\Models\User;
use Illuminate\Auth\Access\Response;

class CampaignPolicy
{
    private const DENIED = 'Akses ditolak.';

    public function create(User $user): Response
    {
        return $user->isAdmin() || $user->hasVerifiedStudentProfile()
            ? Response::allow()
            : Response::deny('Profil mahasiswa Anda harus diverifikasi terlebih dahulu sebelum membuat kampanye.');
    }

    /** Mengubah kampanye beserta dokumen dan kabar terbarunya: pemilik atau admin. */
    public function manage(User $user, Campaign $campaign): Response
    {
        return $campaign->isOwnedBy($user) || $user->isAdmin()
            ? Response::allow()
            : Response::deny(self::DENIED);
    }

    /** Hanya pemilik, admin pun tidak. */
    public function submitForReview(User $user, Campaign $campaign): Response
    {
        return $campaign->isOwnedBy($user) ? Response::allow() : Response::deny(self::DENIED);
    }

    /** Banding atas suspend kampanye: hanya pemilik. */
    public function appeal(User $user, Campaign $campaign): Response
    {
        return $campaign->isOwnedBy($user) ? Response::allow() : Response::deny(self::DENIED);
    }

    /** Hanya pemilik yang profil mahasiswanya sudah terverifikasi. */
    public function requestDisbursement(User $user, Campaign $campaign): Response
    {
        if (!$campaign->isOwnedBy($user)) {
            return Response::deny(self::DENIED);
        }

        return $user->hasVerifiedStudentProfile()
            ? Response::allow()
            : Response::deny('Profil mahasiswa belum terverifikasi.');
    }
}
