# Urunan — Crowdfunding Khusus Mahasiswa

Monorepo platform crowdfunding mahasiswa (**Urunan**) dengan backend **PHP Laravel 13** dan frontend **Next.js (TypeScript + Tailwind CSS)**, mengikuti skema database pada `schema.sql`.

## Struktur Monorepo
- `backend/` — Laravel 13 REST API (Sanctum, Google OAuth via Socialite, Midtrans Core API & Webhook, Role Middleware, Migrations & Seeders)
- `frontend/` — Next.js 15 App Router (React 19, TypeScript, Tailwind CSS, Google Login, Dashboard Donatur/Mahasiswa/Admin)
- `schema.sql` — Skema referensi MySQL/MariaDB

## Fitur Utama
- **Donatur**: login (email atau Google), donasi lewat Midtrans, leaderboard donatur. Metode pembayaran (QRIS, e-wallet, virtual account, kartu, minimarket) dipilih di halaman donasi; daftarnya di `backend/config/midtrans.php` dan `frontend/src/lib/payment-methods.ts`, dan harus aktif di akun Midtrans.
- **Halaman pembayaran** (`/donations/{orderId}`): kode bayar, QR, langkah, sisa waktu, dan progres tampil di situs sendiri lewat Midtrans Core API, dan statusnya diperiksa otomatis. Nomor virtual account Danamon, SeaBank, dan Bank Saqu diminta dari sesi Snap, karena Core API memberi nomor Permata. OVO, DANA, ShopeePay, dan kartu (Visa, Mastercard, JCB) tidak punya kode bayar, jadi langkah terakhirnya dibuka di halaman Midtrans (Snap). i.saku dibayar dengan kode Indomaret yang dimasukkan di aplikasinya, jadi di dashboard Midtrans tercatat sebagai Indomaret.
- **Satu donasi menunggu**: pengguna yang masih punya donasi `pending` harus membayar atau membatalkannya (di dashboard, halaman transaksi, atau halaman donasi) sebelum berdonasi lagi. Pembatalan ikut menutup tagihannya di Midtrans. Donasi yang lewat 24 jam tanpa memilih metode bayar ditandai kedaluwarsa saat diperiksa.
- **Refund** dilakukan dari dashboard Midtrans, dan webhook-nya memperbarui situs. Refund penuh mengubah status donasi menjadi `refunded`. Refund sebagian membiarkannya lunas: `donations.amount` tinggal sisanya dan bagian yang dikembalikan dicatat di `refunded_amount`, sehingga dana kampanye, tier, dan leaderboard ikut berkurang.
- **Thank You Card**: kartu ucapan untuk setiap donasi lunas, tampil setelah pembayaran terkonfirmasi, di Riwayat Donasi, dan di `/dashboard?tab=cards`. Isinya dibaca langsung dari donasi (`ThankYouCardService`, tanpa tabel sendiri) dan hanya bisa dibuka donaturnya. Desainnya mengikuti ikon kategori kampanye (`features/donations/thank-you-card.ts`). Nama dan nominal bisa disembunyikan sebelum kartu disimpan sebagai PNG atau dibagikan.
- **Dampak Kontribusiku** (di atas Riwayat Donasi): total donasi, kampanye unik yang dibantu, dan jumlah donasi dari `/api/my/donations/impact`. Hanya donasi lunas (`paid`) milik pengguna yang dihitung.
- **Tier donatur**: 8 tingkat dari total donasi lunas. Nama dan nominal minimumnya hanya diatur di `backend/config/tiers.php`; `TierService` menghitungnya langsung dari tabel `donations`, jadi refund ikut menurunkan tier. Badge (`TierBadge`) tampil di leaderboard, profil, daftar donatur kampanye, dan Kelola Pengguna, tetapi tidak di marquee. Donasi yang namanya disembunyikan tidak menampilkan tier.
- **Notifikasi**: lonceng di navbar dan `/dashboard?tab=notifications`. Pemilik kampanye diberi tahu soal donasi masuk, keputusan admin, dan pencairan; donatur serta penyimpan kampanye diberi tahu saat ada kabar baru. Pengirimnya `NotificationService`, dipanggil di dalam transaksi kejadiannya. Jumlah yang belum dibaca diperiksa tiap 30 detik selama tab dilihat.
- **Kampanye Tersimpan** (`/dashboard?tab=saved`): tombol Simpan ada di halaman kampanye. Kampanye yang sedang disembunyikan tidak tampil di daftar.
- **Transparansi dana** (tab Dana di halaman kampanye): dana terkumpul, sudah cair, dan dipakai untuk apa, tanpa rekening maupun catatan pencairan. Pemakaiannya dicatat pemilik di tab **Pemakaian Dana** halaman kelola, dengan foto nota opsional yang bisa dilihat publik, dan totalnya tidak bisa melebihi dana yang sudah cair (`FundUsageService`).
- **Pratinjau tautan**: judul, foto, dan progres kampanye tampil saat tautannya dibagikan (`opengraph-image.tsx`), disimpan sekitar 1 menit. Foto WebP belum bisa digambar, jadi diganti persentasenya. Aplikasi seperti WhatsApp hanya bisa membacanya bila situsnya sudah online.
- **Perayaan target**: lencana saat dana melewati 50% dan 100%, dengan konfeti sekali per tonggak di tiap browser.
- **Pengaturan privasi** (`/dashboard?tab=privacy`): setiap pengguna bisa menyembunyikan badge tier, menyembunyikan diri dari leaderboard, atau menyamarkan namanya menjadi "Orang Baik" di semua donasinya (termasuk yang sudah lewat) dan di leaderboard. Admin tetap melihat nama aslinya.
- **Pengaturan akun** (`/dashboard?tab=account`): reset password dengan memasukkan password saat ini; sesi di perangkat lain ikut dikeluarkan. Akun Google yang belum punya password (`users.has_password = false`) bisa langsung membuat password pertamanya.
- **Aktivitas** (`/dashboard?tab=activity`): donasi, suka, tidak suka, kampanye yang dibuat, dan kabar yang ditulis pengguna dalam satu daftar, dengan tab per jenis, filter kategori kampanye, dan pencarian. Dibaca langsung dari tabel asalnya (`ActivityService`), jadi suka yang dibatalkan ikut hilang.
- **Mahasiswa**: pengajuan verifikasi (KTM + selfie), membuat kampanye, galeri, kabar terbaru, dokumen pendukung, dan permintaan pencairan dana.
  - **Kelola kampanye** (`/dashboard/campaigns/{id}`): grafik jumlah donasi dan donatur, donatur tertinggi, daftar donatur, tab **Kelola** (catatan, foto, dan daftar bukti dalam satu halaman), pencairan, dan riwayat penarikan kampanye itu. Donasi anonim dihitung sebagai satu orang dan tidak masuk peringkat.
  - **Riwayat Penarikan** (`/dashboard?tab=withdrawals`): penarikan dari semua kampanye milik pengguna, dengan total dan filter per status.
- **Riwayat Donasi, Riwayat Kampanye, dan Riwayat Penarikan** punya pencarian, filter status, info lengkap saat baris diklik, dan **export CSV** sesuai filter.
- **Admin Panel** (`/admin`):
  - **Kelola Pengguna**: tambah, ubah, cari/filter, dan hapus pengguna.
  - **Suspend & Banding**: suspend dengan tag dan pesan, serta peninjauan banding (lihat di bawah).
  - **Moderasi Kampanye**: tinjau detail dan dokumen, approve/reject, feature, tandai selesai (completed), dan suspend kampanye.
  - **Konfigurasi Web** (menu bertingkat):
    - **Hero Carousel** landing page (lihat di bawah).
    - **Pengumuman**: pita di atas semua halaman, dengan jenis dan tautan opsional.
    - **Marquee Donasi** landing page: donasi terbaru, tertinggi, atau acak, beserta periode, jumlah, dan kecepatannya.
    - **Kategori**: tambah, ubah, dan nonaktifkan kategori kampanye. Yang sudah dipakai kampanye tidak bisa dihapus.
    - **FAQ** landing page. FAQ bawaan (`WebSettingStore`) dipakai sampai admin mengubahnya.
    - **Syarat & Ketentuan** (`/terms`): ubah, tambah, dan urutkan bagiannya. Teks bawaan dipakai sampai admin mengubahnya.
    - **Kontak** (`/contact` dan footer): email, WhatsApp, Instagram, alamat, dan jam layanan. Yang kosong tidak ditampilkan.
    - **Pesan Donasi**: sembunyikan pesan donatur yang tidak pantas dari publik; donasinya tetap tercatat.
  - **Audit Log**: pencarian, filter aksi/objek/admin, dan export CSV sesuai filter.
  - Verifikasi mahasiswa, pencairan dana (foto bukti wajib saat menandai cair, dan bisa dilihat pemilik kampanye), dan laporan.
  - Semua daftar punya pencarian, filter, dan **export CSV** sesuai filter (`Services/Support/CsvExporter`). Nomor rekening di CSV disamarkan.

### Suspend dan banding
- Admin men-suspend pengguna dengan **tag** (`scam`, `abuse`, `spam`, `fake_identity`, `harassment`, `other`) dan **pesan** wajib. Suspend bisa langsung dibuat **permanen**.
- Saat disuspend, semua sesi pengguna dicabut. Ketika mencoba masuk (password atau Google), ia diarahkan ke `/suspended` yang menampilkan tag, pesan, nama admin, dan waktu suspend.
- Akun yang disuspend hanya mendapat **token banding** yang berlaku 1 jam dan hanya bisa dipakai untuk endpoint banding dan logout (`RestrictSuspendedAccounts`).
- Pengguna dapat mengajukan banding (satu yang menunggu pada satu waktu) dan menariknya sebelum diproses. Banding, baik akun maupun kampanye, bisa disertai maksimal **3 lampiran** @ 5 MB (`Services/Support/AppealAttachments`) yang hanya bisa dibuka admin.
- Admin memutuskan banding: **Approve** (akun aktif lagi), **Reject** (alasan wajib, pengguna harus menunggu **7 hari** untuk banding lagi), atau **Suspend Permanen** (alasan wajib, tidak bisa banding lagi).
- Cooldown berlaku per suspend. Setelah banding disetujui lalu pengguna disuspend lagi, suspend baru itu mulai dari nol.
- Semua aksi tercatat di audit log. Admin tidak bisa men-suspend, menghapus, atau menurunkan peran akunnya sendiri, dan harus selalu tersisa satu admin aktif.

### Suspend kampanye dan batas kampanye aktif
- Kampanye aktif dapat di-**suspend** sementara dengan tag dan pesan. Selama itu kampanye tersembunyi dari publik, tidak menerima donasi, dan dananya tidak bisa diajukan untuk dicairkan.
- Pemilik mengajukan banding dari **Dashboard → Kampanye Saya**. Aturannya sama dengan banding akun (`Services/Support/AppealRules`); banding yang disetujui mengaktifkan kampanye kembali.
- Isi kampanye hanya bisa diubah pemiliknya selama masih draft atau ditolak. Setelah diajukan, hanya admin yang bisa mengubahnya (`CampaignPolicy::update`), supaya yang tampil ke publik selalu sudah ditinjau. Foto dan kabar terbaru tetap bisa ditambah pemiliknya, kecuali selama kampanye disuspend (`CampaignPolicy::editContent`).
- **Bukti pendukung** diunggah di form pengajuan: wajib 1 sampai 5 berkas, masing-masing maksimal 5 MB (`CampaignDocument`). Setelah itu hanya bisa diubah saat kampanye ditolak (atau masih draft), lalu diajukan ulang dari halaman kelola.
- Approve/reject hanya berlaku untuk kampanye yang menunggu review; suspend dan feature hanya untuk kampanye aktif; completed juga hanya untuk kampanye aktif. Kampanye yang selesai tetap tampil di publik tetapi tidak menerima donasi; yang disuspend harus di-unsuspend dulu. Status `closed` hanya tersisa pada data lama.
- Satu akun maksimal punya **3 kampanye aktif** (`CampaignQuota::MAX_ACTIVE`). Kampanye yang disuspend ikut dihitung, yang melewati batas waktu tidak. Jika penuh, kampanye baru tidak bisa dibuat maupun disetujui.

### Hero carousel
- Seluruh hero landing page diatur dari **Admin → Konfigurasi Web → Hero Carousel**: tambah, ubah, hapus, aktifkan, dan urutkan slide, serta atur autoplay, interval, dan jumlah slide yang tampil.
- Slide disimpan di `hero_slides` dan pengaturannya di `web_settings`. Slide bisa dihubungkan ke kampanye; dana, target, dan progress selalu dibaca dari tabel `campaigns`.
- Slide yang kampanyenya disuspend, selesai, lewat tenggat, atau dihapus otomatis tidak tampil. Bila tidak ada slide yang tampil, landing page memakai hero bawaan.
- Tiap tombol punya teks, letak, dan tujuan sendiri. Halaman internal diawali `/` atau `#`; URL eksternal wajib `https://`.
- Slide awal: `php artisan db:seed --class=HeroSlideSeeder` (dilewati bila sudah ada slide).

### Penyimpanan file
Semua file unggahan (foto profil, sampul, galeri, bukti pencairan, KTM, selfie, dokumen, lampiran banding) disimpan di **PostgreSQL** pada tabel `stored_files` (kolom `bytea`). Tabel lain hanya menyimpan referensinya.
- File **publik** diakses lewat `/api/files/{uuid}` (dengan ETag dan cache). File **privat** (KTM, selfie, dokumen, lampiran banding) hanya lewat endpoint yang memeriksa hak akses.
- Semua logikanya ada di `Services/Support/FileStorage`; untuk pindah ke S3/R2 cukup ubah kelas itu.
- Konsekuensinya, ukuran database dan backup `pg_dump` ikut bertambah. Perhatikan batas penyimpanan bila memakai PostgreSQL cloud gratisan (umumnya 500 MB sampai 1 GB).

## Instalasi dan Menjalankan Lokal

### Prasyarat
- PHP 8.4 (minimal 8.4.1) dengan ekstensi `pdo_pgsql`, `pdo_sqlite`, `curl`, `mbstring`, `openssl`, `fileinfo`, `zip`. PHP dari XAMPP terlalu lama; lihat [PHP di Windows](#php-di-windows)
- [Composer](https://getcomposer.org)
- Node.js 20+ dan npm
- PostgreSQL

### PHP di Windows
1. Jalankan `winget install PHP.PHP.8.4`, lalu buka terminal baru.
2. Cari foldernya dengan `php -r "echo dirname(PHP_BINARY);"`, dan salin `php.ini-development` di folder itu menjadi `php.ini`.
3. Di `php.ini`, hapus `;` di depan `extension_dir = "ext"` dan `extension=` milik ekstensi di atas.

### Langkah
1. Nyalakan **PostgreSQL**, lalu buat database `web_solusi`.
2. Backend:
   ```bash
   cd backend
   composer install
   cp .env.example .env        # Windows: copy .env.example .env
   php artisan key:generate
   ```
   Isi `backend/.env`: `DB_*`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `MIDTRANS_SERVER_KEY`.
3. Jalankan migrasi dan seeder, lalu nyalakan server (port 8080):
   ```bash
   php artisan migrate:fresh --seed   # menghapus semua tabel lalu membuatnya ulang
   .\serve.bat
   ```
4. Frontend (terminal lain):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Alamat API backend diatur lewat `NEXT_PUBLIC_API_URL` di `frontend/.env.local` (bawaannya `http://localhost:8080`, lihat `frontend/.env.example`).
5. Buka `http://localhost:3000`.

### Login Google
Di Google Cloud Console (OAuth Client ID) tambahkan:
- Authorized redirect URI: `http://localhost:8080/api/auth/google/callback`
- Authorized JavaScript origin: `http://localhost:3000`
- Jika aplikasi berstatus *Testing*, daftarkan email Anda di *Test users*.

Akun dengan email yang sama otomatis terhubung. Bila email itu belum pernah diverifikasi, password lamanya dinonaktifkan dan sesi lainnya dikeluarkan, karena pendaftaran biasa tidak membuktikan siapa pemilik emailnya.

## Deployment ke Coolify
`docker-compose.yml` menjalankan tiga service: `frontend` (port 3000), `backend` (port 80), dan `postgres` dengan volume `postgres_data`. Migrasi berjalan otomatis setiap backend dinyalakan.

1. Buat resource baru dari repository ini, pilih build pack **Docker Compose**, Base Directory `/`, dan Compose file `/docker-compose.yml`.
2. Isi **Environment Variables**:

   | Variabel | Isi |
   | --- | --- |
   | `FRONTEND_URL` (wajib) | Misalnya `https://urunan.example.com`, tanpa `/` di akhir |
   | `BACKEND_URL` (wajib) | Misalnya `https://api.urunan.example.com`, tanpa `/` di akhir |
   | `APP_KEY` (wajib) | Hasil `php artisan key:generate --show`. Jangan diganti setelah dipakai |
   | `DB_PASSWORD` (wajib) | Password acak. Hanya berlaku saat database pertama kali dibuat |
   | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Untuk login Google |
   | `MIDTRANS_SERVER_KEY`, `MIDTRANS_IS_PRODUCTION` | Untuk pembayaran |

3. Di **Domains**, arahkan domain ke service beserta port container-nya: `https://urunan.example.com:3000` ke `frontend` dan `https://api.urunan.example.com:80` ke `backend`. Port ini hanya untuk proxy; pengunjung tetap memakai HTTPS biasa.
4. Deploy. Bila `BACKEND_URL` berubah, deploy ulang, karena nilainya ditanam ke frontend saat build.
5. Isi data awal lewat **Terminal** service `backend`. Jangan menjalankan `db:seed` tanpa `--class`, karena seeder bawaannya membuat akun demo, termasuk admin, dengan password yang diketahui umum.
   ```bash
   php artisan db:seed --class=CategorySeeder --force
   # Daftar dulu lewat situs, lalu jadikan akun itu admin:
   php artisan tinker --execute="App\Models\User::where('email', 'email-anda@example.com')->update(['role' => 'admin']);"
   ```
6. Daftarkan alamat produksi: `<BACKEND_URL>/api/auth/google/callback` dan `<FRONTEND_URL>` di Google Cloud Console, serta `<BACKEND_URL>/api/midtrans/webhook` sebagai Payment Notification URL di Midtrans.

Semua file unggahan ada di database, jadi yang perlu dicadangkan hanya PostgreSQL.

## Struktur Kode

### Backend (`backend/app`)
Alur request: **Route → FormRequest → Controller → Service → Model**.

| Lokasi | Tanggung jawab |
| --- | --- |
| `routes/api/*.php` | Route per domain |
| `Http/Requests` | Validasi input dan pengecekan izin sebelum validasi |
| `Policies` | Aturan siapa boleh melakukan apa |
| `Http/Controllers/Api/<Domain>` | Menerima request, memanggil service, menyusun respons |
| `Services/<Domain>` | Logika bisnis dan query |
| `Services/Midtrans/MidtransClient` | Komunikasi HTTP ke Midtrans |
| `Services/WebConfig` | Konfigurasi situs yang dikelola admin (hero, pengumuman, kategori, FAQ, pesan donasi) |
| `Services/Support` | Penyimpanan file (PostgreSQL) dan audit log |
| `Services/Admin` | Manajemen pengguna, suspend, banding, dan statistik admin |
| `Http/Middleware` | `EnsureRole` (peran), `RestrictSuspendedAccounts` (batasi akun suspend), dan `EnsureValidEncoding` (tolak teks yang rusak) |
| `Exceptions` | `ApiException` untuk pelanggaran aturan bisnis; `Handler` menjadikan semua error API sebagai JSON tanpa detail teknis |
| `Providers/RouteServiceProvider` | Batas permintaan per menit. Batas khusus, misalnya untuk laporan dan webhook, ada di route-nya |
| `Models` | Relasi serta konstanta status (`Campaign::STATUS_ACTIVE`) |

Sesi login berlaku 30 hari (`config/sanctum.php`).

### Frontend (`frontend/src`)

| Lokasi | Tanggung jawab |
| --- | --- |
| `app` | Route Next.js; hanya menyusun komponen |
| `features/<domain>` | `api.ts`, hook, dan `components` milik satu domain |
| `components/ui` | Komponen dasar dari [neobrutalism-components](https://github.com/ekmas/neobrutalism-components) (MIT, Tailwind CSS v4) |
| `components/common`, `components/layout` | Komponen yang dipakai lintas domain |
| `lib` | Klien API, format, dan utilitas tanpa React |
| `types` | Tipe data dari API |

### Menambah fitur
1. Backend: tambah route, FormRequest, method service, lalu method controller.
2. Frontend: tambah fungsi di `features/<domain>/api.ts`, komponennya, lalu pasang di `app`.
3. Tambah test di `backend/tests/Feature`.

## Pengujian
```bash
cd backend && php artisan test
cd frontend && npx tsc --noEmit && npm run lint
```
Test backend memakai SQLite in-memory (butuh ekstensi `pdo_sqlite`), sehingga database PostgreSQL tidak tersentuh.

### Mencegah SQL injection
- Input pengguna selalu dikirim sebagai parameter: lewat query builder, atau `?` beserta binding-nya di `whereRaw`, `selectRaw`, dan `orderByRaw`. Jangan menyambungnya ke teks SQL.
- Nama kolom dan arah urutan tidak bisa menjadi parameter. Pilih dari daftar tetap di kode, bukan langsung dari request.
- `SqlInjectionTest` menyerang semua endpoint baca dan gagal bila teks serangan masuk ke perintah SQL. Bila menambah filter baru, tambahkan namanya di `PARAMETERS`.
