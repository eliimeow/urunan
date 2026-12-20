<?php

// Di belakang proxy, IP pengunjung dibaca dari X-Forwarded-For. Tanpa ini semua pengunjung
// terlihat ber-IP sama, sehingga berbagi satu batas request.
return [
    'proxies' => env('TRUSTED_PROXIES'),
];
