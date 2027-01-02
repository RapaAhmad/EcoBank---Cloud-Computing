# EcoBank — Kelompok Cloud Gang (IF-48-03)

**EcoBank** adalah aplikasi web **Bank Sampah Digital** untuk memudahkan pengelolaan transaksi bank sampah antara admin dan nasabah. Melalui aplikasi ini, admin dapat mencatat setoran sampah, menghitung poin otomatis berdasarkan kategori dan berat, serta mengelola data nasabah dan kategori sampah, sedangkan nasabah dapat memantau saldo dan menukarkan poin yang terkumpul.

Front-end aplikasi terintegrasi dengan back-end HTTP REST API berbasis **Node.js + Express** (tanpa database fisik; seluruh data disimpan sementara dalam objek JSON/Dictionary di memori server sesuai ketentuan Tugas 9 & 10), dan otomatis beralih ke **Mode Demo Statis** saat diakses tanpa server back-end (dapat diatur melalui `ENABLE_DEMO_FALLBACK`).

## Penerapan 3 Prinsip Twelve-Factor App (Tugas 13)
Kedua bagian aplikasi (**front-end** dan **back-end**) menerapkan 3 prinsip utama *Twelve-Factor App Methodologies*:
1. **Codebase (Factor I):** Seluruh kode front-end (`frontend/`), back-end (`backend/`), dan skrip infrastruktur (`aws-ec2/`) dikelola dalam satu repositori Git tunggal dengan `.gitignore` yang menjaga `node_modules/` serta berkas `.env` lokal tidak ikut ter-commit.
2. **Dependencies (Factor II):** Seluruh dependensi dideklarasikan secara eksplisit dan terkunci versinya di masing-masing manifest:
   - Back-end: `backend/package.json` & `backend/package-lock.json` (`express`, `cors`, `dotenv`)
   - Front-end: `frontend/package.json` & `frontend/package-lock.json` (`express`, `dotenv`)
3. **Development Configuration (Factor III – Config):** Seluruh konfigurasi lingkungan dipisahkan dari kode sumber dan dimuat dari *environment variables* (OS env / berkas `.env` melalui `dotenv`), dilengkapi templat `backend/.env.example` dan `frontend/.env.example`:
   - Back-end (`backend/config.js`): `NODE_ENV`, `HOST`, `PORT`, `CORS_ORIGIN`, `SESSION_TTL_HOURS`, `ADMIN_NO_HP`, `ADMIN_PASSWORD`, `DEMO_NASABAH_NO_HP`, `DEMO_NASABAH_PASSWORD`, `LOG_REQUESTS`.
   - Front-end (`frontend/env-config.js`, `frontend/server.js`, `frontend/scripts/generate-config.js`): `APP_ENV`, `HOST`, `PORT`, `API_BASE_URL`, `API_TIMEOUT_MS`, `ENABLE_DEMO_FALLBACK` (disajikan dinamis di `/config.js` saat runtime atau dibangkitkan melalui `npm run build:config` untuk static hosting/Vercel).

## Struktur Folder
- `backend/` — Server HTTP REST API (**Node.js + Express**, CORS aktif, `dotenv` config loader, hashing password dengan built-in `crypto`):
  - `package.json`, `package-lock.json` — Deklarasi & penguncian dependensi back-end.
  - `.env.example` — Templat variabel lingkungan pengembangan untuk back-end.
  - `config.js` — Modul pemuat & validator konfigurasi dari *environment variables* / `.env`.
  - `server.js` — Implementasi REST API EcoBank yang sepenuhnya membaca konfigurasi dari `config.js`.
- `frontend/` — Antarmuka web EcoBank (**HTML, Tailwind CSS, Vanilla JS**) dilengkapi server & manajemen konfigurasi Node.js:
  - `package.json`, `package-lock.json` — Deklarasi & penguncian dependensi front-end.
  - `.env.example` — Templat variabel lingkungan pengembangan untuk front-end.
  - `env-config.js` — Modul pemuat konfigurasi lingkungan front-end (hanya mengekspor variabel publik ke browser).
  - `server.js` — Server front-end Express yang menyajikan aset statis, endpoint `/health`, dan `/config.js` secara dinamis dari *environment variables* (serta memblokir akses HTTP ke berkas internal seperti `.env`).
  - `scripts/generate-config.js` — Skrip `npm run build:config` untuk menghasilkan `config.js` statis dari *environment variables* saat deploy ke Vercel / static hosting.
  - `index.html` — 6 tampilan aplikasi dalam satu shell sidebar (`Dashboard`, `Catat Setoran`, `Riwayat Setoran`, `Data Nasabah`, `Kategori Sampah`, `Tukar Poin`) lengkap dengan hash routing (`#dashboard`, `#setoran`, dll.), responsif desktop & drawer mobile.
  - `auth.html` — Halaman split-card `Masuk` & `Daftar` menggunakan **No. HP** sesuai rancangan Tugas 10.
  - `team.html` — Halaman khusus **Profil Tim Pengembang** memuat **Nama & NIM** keempat anggota kelompok **Cloud Gang** (syarat Tugas 12).
  - `tailwind-config.js` — Token warna (nilai tema gelap dan terang ada di `style.css`), font (`Inter`), radius, dan spacing.
  - `logo.png`, `favicon.png` — Logo EcoBank (latar transparan) dan ikon tab browser.
  - `theme.js` — Tombol mode gelap/terang; pilihan tersimpan di browser, bawaannya gelap.
  - `style.css` — Style pendamping (Material Symbols, animasi modal, toast, dan badge status API).
  - `config.js` — Konfigurasi runtime front-end (`window.ECOBANK_CONFIG`) hasil konfigurasi environment.
  - `app.js` — Logika koneksi HTTP REST API (`fetch()` dengan timeout terkonfigurasi), CRUD modal, kalkulasi poin/saldo otomatis, serta fallback mode demo.
  - `vercel.json` — Konfigurasi deploy Vercel dengan `buildCommand: "npm run build:config"`.
- `aws-ec2/analisis_sistem.sh` — Script Bash sederhana untuk instance Ubuntu EC2 (Tugas 11 No. 3).

## Data Awal (In-Memory JSON)
- **4 Nasabah:** `NSB-001` Budi Santoso (`15.000`), `NSB-002` Siti Rahmawati (`8.000`), `NSB-003` Rina Maharani (`12.000`), `NSB-004` Dewi Lestari (`10.000`)
- **4 Kategori:** `KAT-01` Botol Plastik (PET) (`3.000/kg`), `KAT-02` Kardus Bekas (`2.000/kg`), `KAT-03` Kertas & Koran (`1.500/kg`), `KAT-04` Kaleng Aluminium (`4.000/kg`)
- **5 Setoran (`SET-001` s.d. `SET-005`):** Total **17,5 kg** dan **45.000 poin**

## Cara Menjalankan Lokal (Pengujian HTTP Penuh)
1. **Terminal 1 — Jalankan Back-end:**
   ```bash
   cd backend
   cp .env.example .env
   npm install
   npm run dev
   ```
   Cek `http://localhost:3000/api/health` (atau sesuai `PORT` pada `backend/.env`).

2. **Terminal 2 — Jalankan Front-end:**
   ```bash
   cd frontend
   cp .env.example .env
   npm install
   npm run dev
   ```
   Buka `http://localhost:5500` di browser (atau sesuai `PORT` pada `frontend/.env`). Badge status di bagian bawah sidebar akan otomatis berubah menjadi **API Online (HTTP)**.

   > Untuk deploy statis (misalnya Vercel), atur environment variable `API_BASE_URL` di dashboard platform lalu jalankan `npm run build:config` (sudah otomatis melalui `frontend/vercel.json`).

### Akun Uji Lokal (Dapat Dikonfigurasi via `backend/.env`)
- **Admin:** `08000000000` / `admin123` (`ADMIN_NO_HP` & `ADMIN_PASSWORD`)
- **Nasabah:** `08123456789` / `budi123` (`DEMO_NASABAH_NO_HP` & `DEMO_NASABAH_PASSWORD`)

## Login & Hak Akses API
- `POST /api/auth/login` dan `POST /api/auth/register` mengembalikan `token`. Kirim di header `Authorization: Bearer <token>`.
- Masa berlaku token mengikuti `SESSION_TTL_HOURS` (bawaan 8 jam) dan disimpan di memori, jadi semua pengguna harus masuk lagi setelah back-end di-restart.
- **Tanpa login:** hanya `/api/health`, `/api/summary`, `/api/team`, login, dan daftar.
- **Admin:** semua endpoint.
- **Nasabah:** melihat kategori serta data, setoran, dan penukaran miliknya sendiri, dan menukar poinnya sendiri.
- Sebelum back-end dibuka ke publik, ubah `NODE_ENV=production`, `CORS_ORIGIN`, dan `ADMIN_PASSWORD` melalui berkas `.env` lokal atau *environment variables* pada platform hosting.
