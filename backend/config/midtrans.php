<?php

// Konfigurasi Midtrans (sandbox / production)
$isProduction = filter_var(env('MIDTRANS_IS_PRODUCTION', false), FILTER_VALIDATE_BOOLEAN);

// Data kartu hanya diisi di halaman Midtrans. Midtrans tidak membedakan merek kartunya; `secure` mewajibkan OTP bank (3DS).
$card = ['snap' => 'credit_card', 'params' => ['credit_card' => ['secure' => true]]];

return [
    'server_key' => env('MIDTRANS_SERVER_KEY', ''),
    'is_production' => $isProduction,
    'snap_api_url' => $isProduction
        ? 'https://app.midtrans.com/snap/v1/transactions'
        : 'https://app.sandbox.midtrans.com/snap/v1/transactions',
    'snap_charge_url' => $isProduction
        ? 'https://app.midtrans.com/snap/v2/transactions'
        : 'https://app.sandbox.midtrans.com/snap/v2/transactions',
    'core_api_url' => $isProduction
        ? 'https://api.midtrans.com/v2'
        : 'https://api.sandbox.midtrans.com/v2',

    // Pilihan di halaman donasi. `charge` dikirim ke Core API dan kode bayarnya tampil di halaman kita.
    // `snap` untuk metode yang tidak punya kode bayar di Core API: dibayar di halaman Midtrans (kode `enabled_payments`).
    // Logo dan kategorinya di frontend/src/lib/payment-methods.ts.
    'payment_methods' => [
        'qris' => ['charge' => ['payment_type' => 'qris']],
        'ovo' => ['snap' => 'ovo'],
        'dana' => ['snap' => 'dana'],
        'shopeepay' => ['snap' => 'shopeepay'],
        // Midtrans tidak punya metode i.saku; aplikasinya membayar dengan kode Indomaret
        'isaku' => ['charge' => ['payment_type' => 'cstore', 'cstore' => ['store' => 'indomaret', 'message' => 'Donasi Urunan']]],
        'bca' => ['charge' => ['payment_type' => 'bank_transfer', 'bank_transfer' => ['bank' => 'bca']]],
        'bni' => ['charge' => ['payment_type' => 'bank_transfer', 'bank_transfer' => ['bank' => 'bni']]],
        'bri' => ['charge' => ['payment_type' => 'bank_transfer', 'bank_transfer' => ['bank' => 'bri']]],
        'mandiri' => ['charge' => ['payment_type' => 'echannel', 'echannel' => ['bill_info1' => 'Pembayaran:', 'bill_info2' => 'Donasi Urunan']]],
        'bsi' => ['charge' => ['payment_type' => 'bank_transfer', 'bank_transfer' => ['bank' => 'bsi']]],
        'cimb' => ['charge' => ['payment_type' => 'bank_transfer', 'bank_transfer' => ['bank' => 'cimb']]],
        'permata' => ['charge' => ['payment_type' => 'bank_transfer', 'bank_transfer' => ['bank' => 'permata']]],
        // Core API menerima tiga bank ini, tetapi diam-diam membuat nomor VA Permata. Nomor aslinya diminta dari sesi Snap.
        'danamon' => ['snap' => 'danamon_va', 'has_code' => true],
        'seabank' => ['snap' => 'seabank_va', 'has_code' => true],
        'saqu' => ['snap' => 'saqu_va', 'has_code' => true],
        'visa' => $card,
        'mastercard' => $card,
        'jcb' => $card,
        'alfamart' => ['charge' => ['payment_type' => 'cstore', 'cstore' => ['store' => 'alfamart', 'message' => 'Donasi Urunan']]],
        'indomaret' => ['charge' => ['payment_type' => 'cstore', 'cstore' => ['store' => 'indomaret', 'message' => 'Donasi Urunan']]],
    ],
];
