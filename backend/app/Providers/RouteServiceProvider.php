<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Foundation\Support\Providers\RouteServiceProvider as ServiceProvider;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Str;

class RouteServiceProvider extends ServiceProvider
{
    /**
     * The path to the "home" route for your application.
     *
     * Typically, users are redirected here after authentication.
     *
     * @var string
     */
    public const HOME = '/home';

    /** Parameter route yang berisi ID angka. */
    private const ID_PARAMETERS = [
        'appeal', 'campaign', 'category', 'disbursement', 'document', 'donation',
        'image', 'report', 'slide', 'studentProfile', 'update', 'user',
    ];

    /**
     * Define your route model bindings, pattern filters, and other route configuration.
     *
     * @return void
     */
    public function boot()
    {
        $this->configureRateLimiting();

        // PostgreSQL error 500 untuk ID yang bukan angka atau melebihi bigint; dengan pola ini cukup menjadi 404
        Route::patterns(array_fill_keys(self::ID_PARAMETERS, '[0-9]{1,18}'));

        $this->routes(function () {
            Route::middleware('api')
                ->prefix('api')
                ->group(base_path('routes/api.php'));

            Route::middleware('web')
                ->group(base_path('routes/web.php'));
        });
    }

    /**
     * Configure the rate limiters for the application.
     *
     * @return void
     */
    protected function configureRateLimiting()
    {
        RateLimiter::for('api', function (Request $request) {
            // Satu halaman bisa memuat puluhan gambar, jadi jatahnya terpisah dari permintaan data
            if ($request->is('api/files/*')) {
                return Limit::perMinute(1200)->by('files|' . $request->ip());
            }

            // Guard disebut langsung karena route publik tidak melewati auth:sanctum
            $user = $request->user('sanctum');

            // Satu IP bisa dipakai bersama oleh banyak orang, misalnya Wi-Fi kampus
            return $user
                ? Limit::perMinute(180)->by("user|{$user->id}")
                : Limit::perMinute(600)->by('ip|' . $request->ip());
        });

        // Menebak password satu akun dibatasi lebih ketat daripada banyak orang yang masuk dari satu IP
        RateLimiter::for('login', function (Request $request) {
            $email = $request->input('email');

            return [
                Limit::perMinute(10)->by($request->ip() . '|' . (is_string($email) ? Str::lower($email) : '')),
                Limit::perMinute(60)->by($request->ip()),
            ];
        });
    }
}
