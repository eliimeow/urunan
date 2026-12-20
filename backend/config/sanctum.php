<?php

use Laravel\Sanctum\Sanctum;

// Konfigurasi autentikasi API token Laravel Sanctum
return [
    'stateful' => explode(',', env('SANCTUM_STATEFUL_DOMAINS', sprintf(
        '%s%s',
        'localhost,localhost:3000,127.0.0.1,127.0.0.1:8000,::1',
        Sanctum::currentApplicationUrlWithPort()
    ))),

    'guard' => ['web'],

    // Dalam menit. Setelah 30 hari pengguna masuk lagi, agar token yang bocor tidak berlaku selamanya
    'expiration' => 60 * 24 * 30,

    'middleware' => [
        'verify_csrf_token' => App\Http\Middleware\VerifyCsrfToken::class,
        'encrypt_cookies' => App\Http\Middleware\EncryptCookies::class,
    ],
];
