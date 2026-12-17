# Urunan — Crowdfunding Khusus Mahasiswa

Monorepo platform crowdfunding mahasiswa (**Urunan**) dengan backend **PHP Laravel 9** dan frontend **Next.js (TypeScript + Tailwind CSS)**, mengikuti skema database pada `schema.sql`.

## Struktur Monorepo
- `backend/` — Laravel 9 REST API (Sanctum, Google OAuth via Socialite, Midtrans Snap & Webhook, Role Middleware, Migrations & Seeders)
- `frontend/` — Next.js 14 App Router (TypeScript, Tailwind CSS, Midtrans Snap UI, Google Login, Dashboard Donatur/Mahasiswa/Admin)
- `schema.sql` — Skema referensi MySQL/MariaDB

## Menjalankan Lokal
1. Nyalakan **PostgreSQL**, lalu buat database `web_solusi`.
2. Konfigurasi `backend/.env` (`DB_*`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`).
3. Jalankan migrasi & seeder:
   ```bash
   cd backend
   php artisan migrate:fresh --seed
   .\serve.bat
   ```
4. Jalankan frontend:
   ```bash
   cd frontend
   npm run dev
   ```
5. Buka `http://localhost:3000`.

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
| `Services/Support` | Penyimpanan file dan audit log |
| `Exceptions/ApiException` | Pelanggaran aturan bisnis yang dikirim sebagai JSON |
| `Models` | Relasi serta konstanta status (`Campaign::STATUS_ACTIVE`) |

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
cd backend && php vendor/bin/phpunit
cd frontend && npx tsc --noEmit && npm run lint
```
Test backend memakai SQLite in-memory (butuh ekstensi `pdo_sqlite`), sehingga database PostgreSQL tidak tersentuh.
