<?php

namespace App\Services\Auth;

use App\Models\User;
use App\Services\Support\FileStorage;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Laravel\Socialite\Contracts\User as GoogleUser;

class GoogleAuthService
{
    /**
     * Cari akun berdasarkan Google ID, lalu email, atau buat akun donatur baru.
     * Akun nonaktif dikembalikan apa adanya; pemanggil yang menolak loginnya.
     */
    public function findOrCreateUser(GoogleUser $googleUser): User
    {
        // Email akun Google bisa berganti, sedangkan ID-nya tidak
        $user = User::where('google_id', $googleUser->getId())->first()
            ?? User::where('email', Str::lower($googleUser->getEmail()))->first();

        if (!$user) {
            return $this->createUser($googleUser);
        }

        if ($user->is_active) {
            DB::transaction(fn () => $this->link($user, $googleUser));
        }

        return $user;
    }

    private function link(User $user, GoogleUser $googleUser): void
    {
        $changes = [
            'google_id' => $user->google_id ?: $googleUser->getId(),
            // Foto yang diunggah sendiri tidak ditimpa foto Google
            'avatar' => FileStorage::isPublicUrl($user->avatar)
                ? $user->avatar
                : ($googleUser->getAvatar() ?: $user->avatar),
        ];

        // Pendaftaran biasa tidak membuktikan pemilik emailnya, jadi password dan sesi lama bisa milik orang lain
        if (!$user->email_verified_at) {
            $changes += ['email_verified_at' => now()] + $this->unusablePassword();
            $user->tokens()->delete();
        }

        $user->update($changes);
    }

    private function createUser(GoogleUser $googleUser): User
    {
        $email = Str::lower($googleUser->getEmail());

        return User::create([
            'name' => Str::limit($googleUser->getName() ?: explode('@', $email)[0], 120, ''),
            'email' => $email,
            'email_verified_at' => now(),
            'role' => User::ROLE_DONOR,
            'is_active' => true,
            'google_id' => $googleUser->getId(),
            'avatar' => $googleUser->getAvatar(),
        ] + $this->unusablePassword());
    }

    /** @return array{password: string, has_password: bool}  Password acak; pemiliknya bisa membuat yang baru di Pengaturan */
    private function unusablePassword(): array
    {
        return ['password' => Hash::make(Str::random(32)), 'has_password' => false];
    }
}
