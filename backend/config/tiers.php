<?php

/*
 * Tier donatur dan total donasi lunas minimumnya (Rupiah). Satu-satunya sumber nama dan nominal:
 * frontend menerimanya lewat API. Ubah nominal di sini; tier semua pengguna langsung mengikuti.
 *
 * Urut dari terendah, dan yang pertama harus 0. Ikon dan warnanya dipasangkan lewat `key` di
 * frontend/src/components/common/TierBadge.tsx.
 *
 * Nilai awal disusun dari donasi yang ada (median Rp80.000 per transaksi, total per donatur
 * Rp50.000 sampai Rp1.750.000), supaya tier awal terjangkau dan tiga teratas tetap istimewa.
 */
return [
    ['key' => 'amatir', 'name' => 'Donatur Amatir', 'min_amount' => 0],
    ['key' => 'junior', 'name' => 'Donatur Junior', 'min_amount' => 100_000],
    ['key' => 'senior', 'name' => 'Donatur Senior', 'min_amount' => 300_000],
    ['key' => 'ahli', 'name' => 'Donatur Ahli', 'min_amount' => 750_000],
    ['key' => 'ternama', 'name' => 'Donatur Ternama', 'min_amount' => 1_500_000],
    ['key' => 'terhormat', 'name' => 'Donatur Terhormat', 'min_amount' => 3_000_000],
    ['key' => 'sultan', 'name' => 'Donatur Sultan', 'min_amount' => 7_500_000],
    ['key' => 'filantropi', 'name' => 'Filantropi', 'min_amount' => 20_000_000],
];
