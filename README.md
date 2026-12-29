# EcoBank — Kelompok Cloud Gang (IF-48-03)

**EcoBank** adalah aplikasi web **Bank Sampah Digital** untuk memudahkan pengelolaan transaksi bank sampah antara admin dan nasabah. Melalui aplikasi ini, admin dapat mencatat setoran sampah, menghitung poin otomatis berdasarkan kategori dan berat, serta mengelola data nasabah dan kategori sampah, sedangkan nasabah dapat memantau saldo dan menukarkan poin yang terkumpul.

Front-end aplikasi terintegrasi dengan back-end HTTP REST API berbasis **Node.js + Express** (tanpa database fisik; seluruh data disimpan sementara dalam objek JSON/Dictionary di memori server sesuai ketentuan Tugas 9 & 10), dan otomatis beralih ke **Mode Demo Statis** saat diakses tanpa server back-end.
## Struktur Folder
- `backend/` — Server HTTP REST API (**Node.js + Express**, CORS aktif, hashing password dengan built-in `crypto`).
- `frontend/` — Antarmuka web statis (**HTML, Tailwind CSS via CDN, Vanilla JS**) mengikuti design system EcoBank dari Google Stitch:
  - `index.html` — 6 tampilan aplikasi dalam satu shell sidebar (`Dashboard`, `Catat Setoran`, `Riwayat Setoran`, `Data Nasabah`, `Kategori Sampah`, `Tukar Poin`) lengkap dengan hash routing (`#dashboard`, `#setoran`, dll.), responsif desktop & drawer mobile.
  - `auth.html` — Halaman split-card `Masuk` & `Daftar` menggunakan **No. HP** sesuai rancangan Tugas 10.
  - `team.html` — Halaman khusus **Profil Tim Pengembang** memuat **Nama & NIM** keempat anggota kelompok **Cloud Gang** (syarat Tugas 12).
  - `tailwind-config.js` — Token warna (nilai tema gelap dan terang ada di `style.css`), font (`Inter`), radius, dan spacing.
  - `logo.png`, `favicon.png` — Logo EcoBank (latar transparan) dan ikon tab browser.
  - `theme.js` — Tombol mode gelap/terang; pilihan tersimpan di browser, bawaannya gelap.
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


## Login & Hak Akses API
- `POST /api/auth/login` dan `POST /api/auth/register` mengembalikan `token`. Kirim di header `Authorization: Bearer <token>`.
- Token berlaku 8 jam dan disimpan di memori, jadi semua pengguna harus masuk lagi setelah back-end di-restart.
- **Tanpa login:** hanya `/api/health`, `/api/summary`, `/api/team`, login, dan daftar.
- **Admin:** semua endpoint.
- **Nasabah:** melihat kategori serta data, setoran, dan penukaran miliknya sendiri, dan menukar poinnya sendiri.
- Sebelum back-end dibuka ke publik, ganti kata sandi admin lewat environment variable, misalnya `ADMIN_PASSWORD='kata-sandi-baru' npm start`. File `.env` tidak dibaca otomatis.
