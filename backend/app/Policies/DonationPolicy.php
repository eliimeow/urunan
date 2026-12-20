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

    /** Admin pun tidak: kartunya ucapan pribadi untuk donaturnya. */
    public function viewCard(User $user, Donation $donation): Response
    {
        return $this->cancel($user, $donation);
    }

    public function cancel(User $user, Donation $donation): Response
    {
        return $donation->user_id === $user->id ? Response::allow() : Response::deny('Akses ditolak.');
    }
}
