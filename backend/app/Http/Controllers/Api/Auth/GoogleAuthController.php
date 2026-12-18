<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Services\Auth\AuthService;
use App\Services\Auth\GoogleAuthService;
use Illuminate\Http\RedirectResponse;
use Laravel\Socialite\Facades\Socialite;
use Throwable;

class GoogleAuthController extends Controller
{
    public function __construct(private AuthService $auth, private GoogleAuthService $google)
    {
    }

    public function redirect(): RedirectResponse
    {
        return Socialite::driver('google')->stateless()->redirect();
    }

    public function callback(): RedirectResponse
    {
        try {
            $googleUser = Socialite::driver('google')->stateless()->user();
        } catch (Throwable $e) {
            report($e);
            return $this->toFrontend('/login?error=google');
        }

        if (!$googleUser->getEmail()) {
            return $this->toFrontend('/login?error=google');
        }

        $user = $this->google->findOrCreateUser($googleUser);
        if (!$user->is_active) {
            return $this->toFrontend('/auth/callback?suspended=1&token=' . urlencode($this->auth->issueAppealToken($user)));
        }

        return $this->toFrontend('/auth/callback?token=' . urlencode($this->auth->issueToken($user, 'google')));
    }

    private function toFrontend(string $path): RedirectResponse
    {
        return redirect()->away(rtrim((string) config('app.frontend_url'), '/') . $path);
    }
}
