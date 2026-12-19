<?php

namespace App\Services\WebConfig;

use App\Models\User;
use App\Models\WebSetting;
use App\Services\Support\AuditLogger;
use Illuminate\Support\Carbon;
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
        WebSetting::MARQUEE => ['is_active' => true, 'sort' => 'latest', 'period' => 'all', 'limit' => 10, 'speed' => 'normal'],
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
        WebSetting::TERMS => [
            [
                'title' => 'Tentang layanan',
                'body' => 'Urunan mempertemukan donatur dengan mahasiswa yang membutuhkan bantuan dana. Dengan memakai situs ini, Anda menyetujui syarat dan ketentuan di halaman ini.',
            ],
            [
                'title' => 'Akun',
                'body' => 'Anda perlu masuk untuk berdonasi atau menggalang dana. Isi data yang benar, jaga kerahasiaan kata sandi, dan jangan meminjamkan akun kepada orang lain.',
            ],
            [
                'title' => 'Verifikasi mahasiswa',
                'body' => 'Penggalang dana wajib mengirim data kampus, foto KTM, dan foto selfie untuk diperiksa admin. Pengajuan dengan data yang tidak sesuai akan ditolak.',
            ],
            [
                'title' => 'Kampanye',
                'body' => 'Setiap kampanye ditinjau sebelum tayang. Cerita, foto, dan dokumen harus benar dan milik Anda atau dipakai dengan izin. Penggalang dana bertanggung jawab memakai dana sesuai tujuan yang ditulis.',
            ],
            [
                'title' => 'Donasi dan pembayaran',
                'body' => 'Pembayaran diproses melalui Midtrans dan harus diselesaikan dalam 24 jam sejak donasi dibuat. Periksa kembali kampanye dan nominal sebelum membayar. Bila ada masalah dengan donasi Anda, hubungi kami lewat halaman Kontak.',
            ],
            [
                'title' => 'Pencairan dana',
                'body' => 'Penggalang dana mengajukan pencairan dari dana yang sudah terkumpul. Admin memeriksa pengajuan sebelum dana dikirim ke rekening yang terdaftar di profilnya.',
            ],
            [
                'title' => 'Yang tidak diperbolehkan',
                'body' => 'Dilarang membuat kampanye palsu, memakai identitas orang lain, atau menulis pesan yang menghina, menipu, atau melanggar hukum. Kampanye yang mencurigakan bisa dilaporkan dari halamannya.',
            ],
            [
                'title' => 'Penangguhan',
                'body' => 'Admin dapat menyembunyikan konten serta menangguhkan kampanye atau akun yang melanggar ketentuan ini. Pemiliknya bisa mengajukan banding.',
            ],
            [
                'title' => 'Data pribadi',
                'body' => 'KTM, selfie, dan dokumen pendukung dipakai untuk verifikasi. Donasi anonim tidak menampilkan nama Anda di halaman publik, tetapi tetap tercatat bagi admin.',
            ],
            [
                'title' => 'Perubahan ketentuan',
                'body' => 'Syarat dan ketentuan ini dapat diperbarui sewaktu-waktu. Versi yang berlaku adalah yang tampil di halaman ini.',
            ],
        ],
        // Sengaja kosong: kontak asli diisi admin, dan yang kosong tidak ditampilkan
        WebSetting::CONTACT => ['email' => null, 'whatsapp' => null, 'instagram' => null, 'address' => null, 'hours' => null],
    ];

    public function __construct(private AuditLogger $audit)
    {
    }

    public function get(string $key): array
    {
        return WebSetting::where('key', $key)->first()?->value ?? self::DEFAULTS[$key];
    }

    /** Kapan admin terakhir mengubahnya; null bila masih nilai bawaan. */
    public function updatedAt(string $key): ?Carbon
    {
        return WebSetting::where('key', $key)->first()?->updated_at;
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
