<?php

namespace App\Services\Support;

/** Aturan tautan yang diisi admin: halaman di situs ini, atau URL luar yang memakai HTTPS. */
class SafeLink
{
    public const INTERNAL = 'internal';
    public const EXTERNAL = 'external';
    public const TARGETS = [self::INTERNAL, self::EXTERNAL];

    /** Pesan kesalahan, atau null bila tautannya aman. */
    public static function error(string $target, string $href): ?string
    {
        if ($target === self::EXTERNAL) {
            return str_starts_with($href, 'https://') && filter_var($href, FILTER_VALIDATE_URL) !== false
                ? null
                : 'URL eksternal harus lengkap dan diawali https://.';
        }

        // "//situs.lain" dan "/\situs.lain" dibaca browser sebagai situs lain, jadi ditolak
        return preg_match('~^(/(?![/\\\\])|#[A-Za-z])[^\s\\\\]*$~D', $href) === 1
            ? null
            : 'Halaman internal harus diawali "/" atau "#", misalnya /leaderboard.';
    }
}
