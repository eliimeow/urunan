<?php

namespace App\Policies;

use App\Models\Donation;
use App\Models\User;
use Illuminate\Auth\Access\Response;

class DonationPolicy
{
    public function view(User $user, Donation $donation): Response
    {
        return $donation->user_id === $user->id || $user->isAdmin()
            ? Response::allow()
            : Response::deny('Akses ditolak.');
    }
}
