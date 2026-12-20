<?php

namespace App\Services\Auth;

use App\Models\User;
use App\Services\Support\FileStorage;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Laravel\Socialite\Contracts\User as GoogleUser;

class GoogleAuthService
{
    /**
     * Cari akun berdasarkan Google ID atau email, atau buat akun donatur baru.
     * Akun nonaktif dikembalikan apa adanya; pemanggil yang menolak loginnya.
     */
    public function findOrCreateUser(GoogleUser $googleUser): User
    {
        $user = User::where('google_id', $googleUser->getId())
            ->orWhere('email', Str::lower($googleUser->getEmail()))
            ->first();

        if (!$user) {
            return $this->createUser($googleUser);
        }

        if ($user->is_active) {
            $user->update([
                'google_id' => $user->google_id ?: $googleUser->getId(),
                // Foto yang diunggah sendiri tidak ditimpa foto Google
                'avatar' => FileStorage::isPublicUrl($user->avatar)
                    ? $user->avatar
                    : ($googleUser->getAvatar() ?: $user->avatar),
                'email_verified_at' => $user->email_verified_at ?: now(),
            ]);
        }

        return $user;
    }

    private function createUser(GoogleUser $googleUser): User
    {
        $email = Str::lower($googleUser->getEmail());

        return User::create([
            'name' => $googleUser->getName() ?: explode('@', $email)[0],
            'email' => $email,
            'email_verified_at' => now(),
            'password' => Hash::make(Str::random(32)),
            'has_password' => false,
            'role' => User::ROLE_DONOR,
            'is_active' => true,
            'google_id' => $googleUser->getId(),
            'avatar' => $googleUser->getAvatar(),
        ]);
    }
}
