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

    /** Membuka halaman kelola dan dokumen kampanye: pemilik atau admin. */
    public function manage(User $user, Campaign $campaign): Response
    {
        return $campaign->isOwnedBy($user) || $user->isAdmin()
            ? Response::allow()
            : Response::deny(self::DENIED);
    }

    /** Mengubah foto dan kabar terbaru. Dikunci selama suspend, agar isinya tetap sama saat diperiksa admin. */
    public function editContent(User $user, Campaign $campaign): Response
    {
        return $campaign->status === Campaign::STATUS_SUSPENDED && $this->manage($user, $campaign)->allowed()
            ? Response::deny('Isi kampanye dikunci selama disuspend.')
            : $this->manage($user, $campaign);
    }

    /** Pemilik hanya sebelum kampanyenya diajukan, supaya yang tampil ke publik selalu yang sudah ditinjau admin. */
    public function update(User $user, Campaign $campaign): Response
    {
        if ($user->isAdmin()) {
            return Response::allow();
        }
        if (!$campaign->isOwnedBy($user)) {
            return Response::deny(self::DENIED);
        }

        return in_array($campaign->status, Campaign::SUBMITTABLE_STATUSES, true)
            ? Response::allow()
            : Response::deny('Kampanye yang sudah diajukan tidak bisa diubah lagi. Hubungi admin bila ada yang perlu diperbaiki.');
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
