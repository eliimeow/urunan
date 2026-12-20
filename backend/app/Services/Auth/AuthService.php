<?php

namespace App\Services\Auth;

use App\Exceptions\ApiException;
use App\Models\User;
use App\Services\Support\FileStorage;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class AuthService
{
    public function __construct(private FileStorage $files)
    {
    }

    /** @param  array<string, mixed>  $data  Data tervalidasi dari RegisterRequest */
    public function register(array $data): User
    {
        return User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => Hash::make($data['password']),
            'phone' => $data['phone'] ?? null,
            'role' => User::ROLE_DONOR,
            'is_active' => true,
        ]);
    }

    public function login(string $email, string $password): User
    {
        $user = User::where('email', $email)->first();

        if (!$user || !Hash::check($password, $user->password)) {
            throw new ApiException('Email atau password salah.', 401);
        }

        if (!$user->is_active) {
            throw $this->suspendedException($user);
        }

        return $user;
    }

    /** Ubah nama dan foto profil. Foto lama hanya dihapus bila hasil unggahan sendiri, bukan URL Google. */
    public function updateProfile(User $user, string $name, ?UploadedFile $avatar, bool $removeAvatar): User
    {
        return DB::transaction(function () use ($user, $name, $avatar, $removeAvatar) {
            $previous = $user->avatar;
            $changes = ['name' => $name];

            if ($avatar) {
                $changes['avatar'] = $this->files->storePublic($avatar, 'avatars');
            } elseif ($removeAvatar) {
                $changes['avatar'] = null;
            }

            $user->update($changes);

            if (array_key_exists('avatar', $changes)) {
                $this->files->deletePublic($previous);
            }

            return $user->load('studentProfile');
        });
    }

    /** Sesi di perangkat lain dicabut; hanya token yang sedang dipakai yang tetap berlaku. */
    public function updatePassword(User $user, string $password): User
    {
        return DB::transaction(function () use ($user, $password) {
            $user->update(['password' => Hash::make($password), 'has_password' => true]);
            $user->tokens()->whereKeyNot($user->currentAccessToken()->getKey())->delete();

            return $user->load('studentProfile');
        });
    }

    /**
     * Akun yang disuspend tidak mendapat sesi penuh, hanya token singkat yang berlaku untuk
     * halaman banding (lihat RestrictSuspendedAccounts).
     */
    public function issueAppealToken(User $user): string
    {
        $user->tokens()->where('name', 'appeal')->delete();

        return $user->createToken('appeal', ['appeal'], now()->addHour())->plainTextToken;
    }

    public function suspendedException(User $user): ApiException
    {
        return new ApiException('Akun Anda disuspend.', 403, [
            'code' => 'account_suspended',
            'appeal_token' => $this->issueAppealToken($user),
        ]);
    }

    public function issueToken(User $user, string $name = 'web'): string
    {
        // Server tidak punya penjadwal, jadi token yang kedaluwarsa dibersihkan saat pemiliknya masuk lagi
        $user->tokens()->where('created_at', '<', now()->subMinutes(config('sanctum.expiration')))->delete();

        return $user->createToken($name)->plainTextToken;
    }
}
