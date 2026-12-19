<?php

namespace App\Services\WebConfig;

use App\Models\User;
use App\Models\WebSetting;
use App\Services\Support\AuditLogger;
use Illuminate\Support\Facades\DB;

/** Membaca dan menyimpan pengaturan situs. Nilai bawaan dipakai sampai admin mengubahnya. */
class WebSettingStore
{
    private const DEFAULTS = [
        WebSetting::HERO_CAROUSEL => ['autoplay' => true, 'interval_seconds' => 7, 'max_slides' => 5],
        WebSetting::ANNOUNCEMENT => [
            'is_active' => false,
            'tone' => 'info',
            'message' => null,
            'link_label' => null,
            'target' => 'internal',
            'href' => null,
        ],
        WebSetting::FAQS => [
            [
                'question' => 'Bagaimana saya tahu kampanyenya asli?',
                'answer' => 'Penggalang dana harus mengirim KTM dan foto selfie yang diperiksa admin, dan setiap kampanye ditinjau sebelum tayang. Jika ada yang mencurigakan, gunakan tombol laporkan di halaman kampanye.',
            ],
            [
                'question' => 'Apakah saya harus punya akun untuk berdonasi?',
                'answer' => 'Ya. Anda bisa mendaftar dengan email atau masuk dengan Google. Akun dipakai untuk mencatat riwayat dan status donasi Anda.',
            ],
            [
                'question' => 'Bisakah berdonasi tanpa menampilkan nama?',
                'answer' => 'Bisa. Pilih donasi anonim saat mengisi nominal. Di halaman publik nama Anda tampil sebagai “Hamba Allah” dan tidak masuk leaderboard.',
            ],
            [
                'question' => 'Berapa lama batas waktu pembayarannya?',
                'answer' => '24 jam sejak donasi dibuat. Setelah itu tagihannya kedaluwarsa dan Anda bisa membuat donasi baru.',
            ],
            [
                'question' => 'Bagaimana dana sampai ke mahasiswa?',
                'answer' => 'Mahasiswa mengajukan pencairan dari dana yang sudah terkumpul. Admin memeriksanya sebelum dana dikirim ke rekening di profil mahasiswa tersebut.',
            ],
        ],
    ];

    public function __construct(private AuditLogger $audit)
    {
    }

    public function get(string $key): array
    {
        return WebSetting::where('key', $key)->first()?->value ?? self::DEFAULTS[$key];
    }

    /** Baris pengaturannya, untuk dicatat di audit log. */
    public function row(string $key): WebSetting
    {
        return WebSetting::firstOrCreate(['key' => $key], ['value' => self::DEFAULTS[$key]]);
    }

    public function put(User $admin, string $key, array $value, string $action): void
    {
        DB::transaction(function () use ($admin, $key, $value, $action) {
            $row = $this->row($key);
            $old = $row->value;
            $row->update(['value' => $value]);
            $this->audit->record($admin, $action, $row, $old, $value);
        });
    }
}
