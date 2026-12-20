<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Services\Auth\AuthService;
use App\Services\Auth\GoogleAuthService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Laravel\Socialite\Facades\Socialite;
use Throwable;

class GoogleAuthController extends Controller
{
    /** Penanda bahwa login dimulai dari browser yang sama, agar orang lain tidak bisa memasukkan korban ke akunnya sendiri. */
    private const STATE_COOKIE = 'google_login_state';
    private const STATE_MINUTES = 10;

    public function __construct(private AuthService $auth, private GoogleAuthService $google)
    {
    }

    public function redirect(Request $request): RedirectResponse
    {
        $state = Str::random(40);

        // Lax, bukan Strict: kembalinya dari Google adalah navigasi lintas situs
        return Socialite::driver('google')->stateless()->with(['state' => $state])->redirect()->withCookie(
            cookie(self::STATE_COOKIE, $state, self::STATE_MINUTES, secure: $request->secure(), sameSite: 'lax')
        );
    }

    public function callback(Request $request): RedirectResponse
    {
        $state = $this->filter($request, 'state');
        if ($state === null || $request->cookie(self::STATE_COOKIE) !== $state) {
            return $this->toFrontend('/login?error=google');
        }

        try {
            $googleUser = Socialite::driver('google')->stateless()->user();
        } catch (Throwable $e) {
            report($e);
            return $this->toFrontend('/login?error=google');
        }

        // Akun dicocokkan lewat email, jadi email yang belum diverifikasi Google tidak bisa dipercaya
        if (!$googleUser->getEmail() || !($googleUser->getRaw()['email_verified'] ?? false)) {
            return $this->toFrontend('/login?error=google');
        }

        $user = $this->google->findOrCreateUser($googleUser);
        if (!$user->is_active) {
            return $this->toCallback(['suspended' => 1, 'token' => $this->auth->issueAppealToken($user)]);
        }

        return $this->toCallback([
            'token' => $this->auth->issueToken($user, 'google'),
            'password_reset' => $user->wasChanged('has_password') ? 1 : null,
        ]);
    }

    /** Dikirim lewat hash, karena hash tidak ikut tercatat di log server maupun header Referer. */
    private function toCallback(array $params): RedirectResponse
    {
        return $this->toFrontend('/auth/callback#' . http_build_query($params));
    }

    private function toFrontend(string $path): RedirectResponse
    {
        return redirect()->away(rtrim((string) config('app.frontend_url'), '/') . $path);
    }
}
