<?php

// Konfigurasi Midtrans (sandbox / production)
$isProduction = filter_var(env('MIDTRANS_IS_PRODUCTION', false), FILTER_VALIDATE_BOOLEAN);

return [
    'server_key' => env('MIDTRANS_SERVER_KEY', ''),
    'client_key' => env('MIDTRANS_CLIENT_KEY', ''),
    'is_production' => $isProduction,
    'snap_api_url' => $isProduction
        ? 'https://app.midtrans.com/snap/v1/transactions'
        : 'https://app.sandbox.midtrans.com/snap/v1/transactions',
    'status_api_url' => $isProduction
        ? 'https://api.midtrans.com/v2'
        : 'https://api.sandbox.midtrans.com/v2',
    'snap_js_url' => $isProduction
        ? 'https://app.midtrans.com/snap/snap.js'
        : 'https://app.sandbox.midtrans.com/snap/snap.js',

    // Pilihan di halaman donasi => kode `enabled_payments` milik Snap.
    // Logo dan kategorinya di frontend/src/lib/payment-methods.ts.
    'payment_methods' => [
        'qris' => 'other_qris',
        'ovo' => 'ovo',
        'dana' => 'dana',
        'bca' => 'bca_va',
        'bni' => 'bni_va',
        'bri' => 'bri_va',
        'mandiri' => 'echannel',
        'permata' => 'permata_va',
        'alfamart' => 'alfamart',
        'indomaret' => 'indomaret',
    ],
];
