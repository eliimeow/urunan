<?php

// Konfigurasi CORS agar frontend Next.js dapat mengakses API
return [
    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['*'],

    'allowed_origins' => [env('FRONTEND_URL', 'http://localhost:3000')],

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    // Browser menyimpan hasil preflight 2 jam, jadi tidak dikirim ulang tiap request
    'max_age' => 7200,

    'supports_credentials' => true,
];
