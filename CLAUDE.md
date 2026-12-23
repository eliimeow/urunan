# Urunan: panduan kerja

Platform crowdfunding mahasiswa. `backend/` Laravel 13 (REST API), `frontend/` Next.js 15 App Router + TypeScript + Tailwind CSS v4. Struktur folder, alur backend, dan cara menjalankan ada di [README.md](README.md); jangan disalin ke sini.

## Prinsip

1. **Pakai yang sudah ada.** Cari di `components/common`, `components/ui`, `hooks`, dan `lib` sebelum membuat yang baru.
2. **Satu sumber untuk satu hal.** Warna, format, label status, dan aturan bisnis hanya didefinisikan di satu tempat.
3. **Tidak ada kode mati.** Lihat bagian "Kode mati".
4. **Perubahan sekecil kebutuhan.** Jangan merombak yang tidak diminta, dan jangan menambah dependency bila CSS, SVG, atau library yang ada sudah cukup.

## Desain UI/UX

Gaya: neo-brutalism. Border hitam tebal, hard shadow, sudut kecil, warna datar. Filosofinya: *maximalist in expression, minimal in clutter*. Prioritas saat berbenturan: keterbacaan, lalu aksi utama, lalu informasi donasi, baru dekorasi.

### Token
Semua token ada di `frontend/src/app/globals.css`. Jangan menulis hex, `bg-red-500`, atau `shadow-lg` di komponen. Pengecualiannya hanya tiga: warna kulit dan rambut di `illustrations.tsx`, kursor di `public/images/cursors`, dan gambar pratinjau tautan di `ShareImage.tsx`. Dua yang terakhir tidak bisa membaca token, jadi samakan manual bila warna tema berubah.

| Token | Dipakai untuk |
| --- | --- |
| `main` (hijau) | Brand, aksi utama, berhasil |
| `warning` (kuning) | Menunggu, perhatian, CTA di atas latar hijau |
| `danger` (merah) | Gagal, ditolak, aksi yang sulit dibatalkan |
| `info` (biru) | Informasi, sedang diproses |
| `accent` (ungu), `highlight` (pink) | Pembeda visual dan dekorasi, bukan status |
| `silver`, `bronze` | Peringkat 2 dan 3, lewat `rank-colors.ts` |
| `background`, `secondary-background` | Latar halaman (mint) dan latar kartu (putih); hijau tua di mode gelap |
| `invalid` | Pesan validasi form, lewat prop `error` pada `Field` dan `INVALID_CLASS`; `danger` kurang kontras sebagai teks kecil |

- Border `border-2 border-border` untuk komponen dan `border-4` untuk batas section. Bayangan `shadow-shadow`, sudut `rounded-base`.
- Judul dan angka penting memakai `font-heading` (Bricolage Grotesque); teks lain Plus Jakarta Sans. Jangan menambah jenis huruf ketiga. Teks di atas warna selalu hitam, kecuali di atas `danger-strong` dan `border` (putih) serta `foreground` (`secondary-background`).
- Mode gelap: `bg-*` dari token sudah membawa warna teksnya, jadi jangan menambah `text-foreground` atau `dark:` tanpa perlu. Bila latar berwarna berada di elemen saudara (penanda tab), teksnya perlu `text-main-foreground`. Gambar yang warnanya harus tetap memakai `theme-light`.
- Warna status hanya lewat `StatusBadge`; warna peringkat hanya lewat `features/donations/rank-colors.ts`; ikon dan warna tier hanya lewat `common/TierBadge`.

### Komponen yang wajib dipakai

| Kebutuhan | Pakai |
| --- | --- |
| Tombol, dan tautan bergaya tombol | `Button`, `buttonVariants()`; `LoadingButton` saat mengirim data |
| Halaman dengan sidebar | `PanelLayout`, dengan isi di dalam `PanelCard` |
| Daftar berhalaman | `usePagedList` atau `useFilteredList` + `PagedList`; tab, pencarian, dan CSV lewat `ListTabs` |
| Baris daftar dan detailnya | `DataRow` + `DetailDialog` |
| Angka ringkasan | `StatCard` |
| Input form | `Field`, `TextField`, dan `PasswordField` (dengan tombol mata) dari `common/form` |
| Pilihan satu nilai | `SelectInput` di form, `FilterSelect` untuk filter, `Combobox` bila perlu pencarian; bukan `<select>` native |
| Unggah foto atau berkas | `AttachmentField`; `AttachmentListField` untuk beberapa berkas |
| Konfirmasi | `confirmAction()`, bukan `window.confirm` |
| Hasil aksi | `runAction()` (toast), bukan `alert()` |
| Tooltip | `Hint` |
| Memuat | Kerangka dari `common/skeletons`, bentuknya menyerupai isi akhirnya |
| Kosong dan gagal | `EmptyNote`; `LoadError` atau `Alert tone="error"` dengan tombol coba lagi |
| Rupiah, angka, tanggal | `lib/format` |

Setiap tampilan data harus menangani empat keadaan: memuat, kosong, gagal, dan berisi.

### Dekorasi
- Bentuk dari `common/Decor`, gambar dari `common/illustrations`, dan latar halaman dari `common/PageBackdrop`. Yang baru ditambahkan di sana, memakai token dan outline hitam yang sama.
- Takaran per halaman:
  - **Landing page dan leaderboard:** ekspresif di hero dan CTA, secukupnya di section lain.
  - **Dashboard dan admin:** hanya di kepala halaman, latar halaman, dan keadaan kosong. Tabel, form, dan filter tetap polos.
  - **Kartu kampanye:** tanpa dekorasi. Foto, nominal, dan progress tidak boleh tertutup.
- Kepala halaman, latar halaman, dan footer memakai bentuk yang berbeda, supaya tidak monoton saat terlihat bersamaan.
- Satu fokus besar per section, sisanya aksen kecil. Dekorasi harus punya alasan visual, bukan pengisi ruang kosong.
- Selalu `aria-hidden` dan `pointer-events-none`, tidak menyentuh teks, dan dikurangi atau disembunyikan di layar kecil.

### Animasi
- Konten masuk memakai `Reveal`. Dekorasi memakai `decor-float`, `decor-spin`, `decor-twinkle`, atau `decor-parallax`.
- Hanya animasikan `transform` dan `opacity`, agar tata letak tidak bergeser. Pengecualiannya pergantian mode terang dan gelap (`lib/theme.ts`), yang menyebar lewat `clip-path`.
- Animasi baru wajib berada di dalam `prefers-reduced-motion: no-preference`, atau dimatikan dengan `motion-reduce:`.

### Responsif, aksesibilitas, dan teks
- Rancang dari ponsel. Tidak boleh ada gulir horizontal halaman atau nominal terpotong, mulai lebar 320px.
- Elemen yang bisa diklik adalah `button` atau `a`/`Link`, bukan `div`. Fokus keyboard harus terlihat, dan tombol ikon punya `aria-label`.
- Kursor bertema diatur di `globals.css`. Untuk elemen yang bisa diklik di luar tombol dan tautan, pakai `cursor-pointer`; jangan menulis `cursor: pointer` langsung. Lingkaran kursor, jejak, dan sudut hover dari `common/CustomCursor` mengikuti aturan itu otomatis; bila yang terlihat sebagai tombol bukan elemen yang diklik, tandai dengan `data-cursor-outline`.
- Informasi tidak hanya disampaikan lewat warna; sertakan teks atau ikon.
- Teks antarmuka berbahasa Indonesia, menyapa dengan "Anda", singkat. Tombol memakai kata kerja ("Ajukan Kampanye"). Pesan gagal menyebutkan apa yang bisa dilakukan pengguna.

## Kode frontend

- `app/` hanya menyusun komponen. Logika satu domain di `features/<domain>`: request di `api.ts`, state di hook, tampilan di `components`.
- Komponen yang dipakai lebih dari satu domain pindah ke `components/common`. `components/ui` adalah komponen dasar pihak ketiga; bungkus di `common`, dan ubah hanya bila perlu untuk semua pemakainya.
- Ekstrak bila pola yang sama muncul lagi dan memang berubah karena alasan yang sama. Jangan membuat abstraksi, prop, atau opsi untuk kebutuhan yang belum ada.
- Variasi lewat prop bermakna (`tone`, `size`, `art`), bukan menyalin komponen. Gabungkan kelas dengan `cn()`.
- Tipe respons API ada di `types/`. Jangan memakai `any` atau menonaktifkan aturan ESLint.
- Request hanya lewat `lib/api-client`. Fungsi untuk `useLoad` dan `usePagedList` harus stabil (fungsi modul atau `useCallback`).
- Komentar berbahasa Indonesia dan menjelaskan *alasan*, bukan mengulang kodenya.

## Kode mati

Sebelum selesai, pastikan perubahan tidak meninggalkan:
- import, variabel, prop, export, tipe, atau file yang tidak dipakai;
- kode yang dikomentari, `console.log`, atau TODO tanpa konteks;
- kelas, `@utility`, atau `@keyframes` yang tidak dirujuk;
- versi lama dari komponen yang sudah diganti. Pindahkan semua pemakainya, lalu hapus.

## Jebakan

- `cn()` membuang `bg-grid` atau `bg-dots` bila digabung dengan `bg-<warna>`, karena dianggap sama-sama latar. Tulis keduanya sebagai string biasa atau pada elemen terpisah.
- Section dengan dekorasi yang keluar batas memakai `overflow-clip`, bukan `overflow-hidden`, karena `hidden` mematikan `decor-parallax`.
- Jangan menjalankan `npm run build` saat `npm run dev` berjalan; keduanya menulis ke `.next`.

## Pemeriksaan sebelum selesai

```bash
cd frontend && npx tsc --noEmit --noUnusedLocals --noUnusedParameters && npm run lint
cd backend && php artisan test    # bila backend berubah
```

Untuk perubahan tampilan, buka halamannya di lebar 375, 768, dan 1440. Periksa keempat keadaan data, navigasi keyboard, konsol tanpa error, dan mode reduced motion. Bila ada yang tidak sempat diperiksa, sebutkan.
