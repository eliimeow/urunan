# Urunan — Crowdfunding Khusus Mahasiswa

Monorepo platform crowdfunding mahasiswa (**Urunan**) dengan backend **PHP Laravel 9** dan frontend **Next.js (TypeScript + Tailwind CSS)**, mengikuti skema database pada `schema.sql`.

## Struktur Monorepo
- `backend/` — Laravel 9 REST API (Sanctum, Google OAuth via Socialite, Midtrans Snap & Webhook, Role Middleware, Migrations & Seeders)
- `frontend/` — Next.js 14 App Router (TypeScript, Tailwind CSS, Midtrans Snap UI, Google Login, Dashboard Donatur/Mahasiswa/Admin)
- `schema.sql` — Skema referensi MySQL/MariaDB

## Menjalankan Lokal
1. Nyalakan **MySQL** di XAMPP Control Panel, lalu buat database `web_solusi`.
2. Konfigurasi `backend/.env` (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`).
3. Jalankan migrasi & seeder:
   ```bash
   cd backend
   php artisan migrate:fresh --seed
   php artisan serve
   ```
4. Jalankan frontend:
   ```bash
   cd frontend
   npm run dev
   ```
5. Buka `http://localhost:3000`.
