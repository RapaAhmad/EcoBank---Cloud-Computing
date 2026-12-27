# EcoBank — Kelompok Cloud Gang (IF-48-03)

Aplikasi web **Bank Sampah Digital (EcoBank)** dengan desain antarmuka hasil ekspor **Google Stitch** yang sudah terintegrasi penuh ke back-end HTTP REST API **Node.js + Express** (tanpa database, data disimpan sementara dalam objek JSON/Dict di memori sesuai aturan Tugas 9 & 10).

## Struktur Folder
- `backend/` — Server HTTP REST API (**Node.js + Express**, CORS aktif, hashing password dengan built-in `crypto`).
- `frontend/` — Antarmuka web statis (**HTML, Tailwind CSS via CDN, Vanilla JS**) mengikuti design system EcoBank dari Google Stitch:
  - `index.html` — 6 tampilan aplikasi dalam satu shell sidebar (`Dashboard`, `Catat Setoran`, `Riwayat Setoran`, `Data Nasabah`, `Kategori Sampah`, `Tukar Poin`) lengkap dengan hash routing (`#dashboard`, `#setoran`, dll.), responsif desktop & drawer mobile.
  - `auth.html` — Halaman split-card `Masuk` & `Daftar` menggunakan **No. HP** sesuai rancangan Tugas 10.
  - `team.html` — Halaman khusus **Profil Tim Pengembang** memuat **Nama & NIM** keempat anggota kelompok **Cloud Gang** (syarat Tugas 12).
  - `tailwind-config.js` — Token warna, font (`Plus Jakarta Sans`, `JetBrains Mono`), radius, dan spacing dari `ecobank_design_system.md`.
  - `style.css` — Style pendamping (Material Symbols, animasi modal, toast, dan badge status API).
  - `config.js` — Pengaturan `API_BASE_URL` (otomatis ke `http://localhost:3000` saat lokal dan beralih ke Mode Demo Statis saat di Vercel tanpa back-end publik).
  - `app.js` — Logika koneksi HTTP REST API (`fetch()`), CRUD modal, kalkulasi poin/saldo otomatis, serta fallback mode demo.
- `aws-ec2/analisis_sistem.sh` — Script Bash sederhana untuk instance Ubuntu EC2 (Tugas 11 No. 3).

## Data Awal (In-Memory JSON)
- **4 Nasabah:** `NSB-001` Budi Santoso (`15.000`), `NSB-002` Siti Rahmawati (`8.000`), `NSB-003` Rina Maharani (`12.000`), `NSB-004` Dewi Lestari (`10.000`)
- **4 Kategori:** `KAT-01` Botol Plastik (PET) (`3.000/kg`), `KAT-02` Kardus Bekas (`2.000/kg`), `KAT-03` Kertas & Koran (`1.500/kg`), `KAT-04` Kaleng Aluminium (`4.000/kg`)
- **5 Setoran (`SET-001` s.d. `SET-005`):** Total **17,5 kg** dan **45.000 poin**

## Cara Menjalankan Lokal (Pengujian HTTP Penuh)
1. Terminal 1 — jalankan back-end:
   ```bash
   cd backend
   npm install
   npm start
   ```
   Cek `http://localhost:3000/api/health`.

2. Terminal 2 — jalankan front-end (atau pakai ekstensi **Live Server** di VS Code):
   ```bash
   cd frontend
   npx serve .
   ```
   Badge status di bagian bawah sidebar akan otomatis berubah menjadi **API Online (HTTP)**.

### Akun Uji Lokal
- **Admin:** `08000000000` / `admin123`
- **Nasabah:** `08123456789` / `budi123`

## Push ke GitHub (Tugas 11)
```bash
git init
git add .
git commit -m "EcoBank: integrasi UI Google Stitch + Node.js/Express HTTP API"
git branch -M main
git remote add origin https://github.com/USERNAME/ecobank-cloudgang.git
git push -u origin main
```

## Deploy Front-End ke Vercel (Tugas 12)
1. Login ke [vercel.com](https://vercel.com) dengan akun GitHub (paket gratis **Hobby**).
2. Klik **Add New -> Project** -> pilih repository `ecobank-cloudgang`.
3. Ubah **Root Directory** menjadi `frontend`.
4. **Framework Preset**: `Other`.
5. Klik **Deploy** hingga status **Ready**.
6. Saat diakses di URL `*.vercel.app` tanpa back-end publik, aplikasi otomatis berjalan dalam **Mode Demo Statis** agar semua fitur dan interaksi CRUD tetap bisa diuji.
