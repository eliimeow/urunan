<?php

namespace App\Services\Auth;

use App\Exceptions\ApiException;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

class AuthService
{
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
            throw new ApiException('Akun Anda dinonaktifkan.', 403);
        }

        return $user;
    }

    public function issueToken(User $user, string $name = 'web'): string
    {
        return $user->createToken($name)->plainTextToken;
    }
}
