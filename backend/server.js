const express = require("express");
const cors = require("cors");
const crypto = require("crypto");
const config = require("./config");

const app = express();
const PORT = config.port;
const HOST = config.host;
const CORS_ORIGIN = config.corsOrigin;

app.use(
  cors({
    origin: CORS_ORIGIN === "*" ? true : CORS_ORIGIN.split(",").map((s) => s.trim()),
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json());

if (config.logRequests) {
  app.use((req, res, next) => {
    const start = Date.now();
    res.on("finish", () => {
      console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ${res.statusCode} (${Date.now() - start}ms)`);
    });
    next();
  });
}

// Helper hash password menggunakan built-in Node.js crypto (tanpa dependency tambahan)
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, keyHex] = String(stored || "").split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 32);
  const storedBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

// Data hardcoded dalam memori (JSON / Object) — tanpa database sesuai aturan Tugas 9 & 10.
// Total berat awal: 5.0 + 4.0 + 2.0 + 4.0 + 2.5 = 17,5 kg
// Total poin awal : 15.000 + 8.000 + 6.000 + 6.000 + 10.000 = 45.000 poin
const db = {
  nasabah: [
    { id: "NSB-001", nama: "Budi Santoso", no_hp: "08123456789", alamat: "Jl. Melati No. 14", total_poin: 15000 },
    { id: "NSB-002", nama: "Siti Rahmawati", no_hp: "08129876543", alamat: "Jl. Kenanga No. 8", total_poin: 8000 },
    { id: "NSB-003", nama: "Rina Maharani", no_hp: "08134567890", alamat: "Jl. Anggrek No. 22", total_poin: 12000 },
    { id: "NSB-004", nama: "Dewi Lestari", no_hp: "08156789012", alamat: "Jl. Mawar No. 5", total_poin: 10000 },
  ],
  kategori_sampah: [
    { id: "KAT-01", jenis: "Botol Plastik (PET)", poin_per_kg: 3000, kode_ikon: "plastik" },
    { id: "KAT-02", jenis: "Kardus Bekas", poin_per_kg: 2000, kode_ikon: "kardus" },
    { id: "KAT-03", jenis: "Kertas & Koran", poin_per_kg: 1500, kode_ikon: "kertas" },
    { id: "KAT-04", jenis: "Kaleng Aluminium", poin_per_kg: 4000, kode_ikon: "logam" },
  ],
  setoran: [
    { id: "SET-001", nasabah_id: "NSB-003", kategori_id: "KAT-03", berat_kg: 4.0, poin_didapat: 6000, tanggal: "2026-12-20" },
    { id: "SET-002", nasabah_id: "NSB-004", kategori_id: "KAT-04", berat_kg: 2.5, poin_didapat: 10000, tanggal: "2026-12-22" },
    { id: "SET-003", nasabah_id: "NSB-002", kategori_id: "KAT-02", berat_kg: 4.0, poin_didapat: 8000, tanggal: "2026-12-24" },
    { id: "SET-004", nasabah_id: "NSB-001", kategori_id: "KAT-01", berat_kg: 5.0, poin_didapat: 15000, tanggal: "2026-12-25" },
    { id: "SET-005", nasabah_id: "NSB-003", kategori_id: "KAT-01", berat_kg: 2.0, poin_didapat: 6000, tanggal: "2026-12-26" },
  ],
  penukaran: [],
  users: [
    {
      id: "USR-001",
      nama: "Admin EcoBank",
      no_hp: config.adminNoHp,
      role: "admin",
      password_hash: hashPassword(config.adminPassword),
    },
    {
      id: "USR-002",
      nama: "Budi Santoso",
      no_hp: config.demoNasabahNoHp,
      role: "nasabah",
      nasabah_id: "NSB-001",
      password_hash: hashPassword(config.demoNasabahPassword),
    },
  ],
};

// Profil kelompok Cloud Gang (Tugas 12: Nama & NIM)
const teamMembers = [
  { nama: "Muhammad Azmi Najib Gunawan", nim: "103012400090" },
  { nama: "Hafidz Akbar Fazlullah", nim: "103012430015" },
  { nama: "Rafa Ahmad Aulia", nim: "103012400169" },
  { nama: "Yafi Alifudin Pranaja", nim: "103012400222" },
];

// Nomor ID tertinggi yang pernah dihapus, supaya ID lama tidak dipakai ulang oleh data baru.
const idTerhapus = {};

function tandaiIdTerhapus(id) {
  const [, prefix, nomor] = String(id).match(/^(.*?)(\d+)$/) || [];
  if (nomor) idTerhapus[prefix] = Math.max(idTerhapus[prefix] || 0, parseInt(nomor, 10));
}

// Samakan format No. HP (spasi, strip, +62) sebelum dibandingkan.
function normalHp(no_hp) {
  const digit = String(no_hp || "").replace(/\D/g, "").replace(/^62/, "0");
  return digit || String(no_hp || "").trim();
}

function noHpDipakai(no_hp, kecualiNasabahId = null) {
  const hp = normalHp(no_hp);
  return (
    db.nasabah.some((n) => n.id !== kecualiNasabahId && normalHp(n.no_hp) === hp) ||
    db.users.some((u) => (!kecualiNasabahId || u.nasabah_id !== kecualiNasabahId) && normalHp(u.no_hp) === hp)
  );
}

// Tanggal harus berformat YYYY-MM-DD dan benar-benar ada di kalender.
function tanggalValid(tanggal) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) return false;
  const d = new Date(`${tanggal}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === tanggal;
}

// Berat dibulatkan ke 2 desimal dulu, supaya berat tersimpan dan poin selalu cocok.
function bulatkanBerat(berat) {
  return Number(Number(berat).toFixed(2));
}

function nextId(list, prefix, padLen = 3) {
  let max = idTerhapus[prefix] || 0;
  for (const item of list) {
    const match = String(item.id || "").match(/(\d+)$/);
    if (match) {
      const num = parseInt(match[1], 10);
      if (!Number.isNaN(num) && num > max) max = num;
    }
  }
  return `${prefix}${String(max + 1).padStart(padLen, "0")}`;
}

// Saldo nasabah setelah poin sebuah setoran ditarik kembali (dan diganti poinPengganti).
// Hasil negatif berarti sebagian poinnya sudah ditukar, jadi koreksi harus ditolak.
function saldoSetelahKoreksi(nasabah, poinLama, poinPengganti = 0) {
  return nasabah.total_poin - poinLama + poinPengganti;
}

function pesanPoinSudahDitukar(setoran, nasabah) {
  return `Setoran ${setoran.id} tidak bisa diubah/dihapus karena poinnya sudah ditukar. Saldo ${nasabah.nama}: ${nasabah.total_poin.toLocaleString("id-ID")} poin.`;
}

function enrichSetoran(s) {
  const nasabah = db.nasabah.find((n) => n.id === s.nasabah_id);
  const kategori = db.kategori_sampah.find((k) => k.id === s.kategori_id);
  return {
    ...s,
    nasabah_nama: nasabah ? nasabah.nama : "(Nasabah dihapus)",
    kategori_jenis: kategori ? kategori.jenis : "(Kategori dihapus)",
    kode_ikon: kategori ? kategori.kode_ikon : "lainnya",
  };
}

function enrichNasabah(n) {
  const total_berat_kg = db.setoran
    .filter((s) => s.nasabah_id === n.id)
    .reduce((sum, s) => sum + Number(s.berat_kg || 0), 0);
  return {
    ...n,
    alamat: n.alamat || "-",
    total_berat_kg: Number(total_berat_kg.toFixed(2)),
  };
}

// --- SESI LOGIN (token acak di memori, durasi mengikuti SESSION_TTL_HOURS) ---
const MASA_SESI_MS = config.sessionTtlMs;
const sesiLogin = new Map(); // token -> { userId, berakhir }

function buatSesi(user) {
  const sekarang = Date.now();
  for (const [token, sesi] of sesiLogin) {
    if (sesi.berakhir <= sekarang) sesiLogin.delete(token);
  }
  const token = crypto.randomBytes(32).toString("hex");
  sesiLogin.set(token, { userId: user.id, berakhir: sekarang + MASA_SESI_MS });
  return token;
}

function wajibLogin(req, res, next) {
  const [, token] = String(req.headers.authorization || "").match(/^Bearer (\S+)$/i) || [];
  const sesi = token && sesiLogin.get(token);
  const user = sesi && sesi.berakhir > Date.now() && db.users.find((u) => u.id === sesi.userId);
  if (!user) return res.status(401).json({ error: "Silakan masuk terlebih dahulu." });
  req.user = user;
  req.token = token;
  next();
}

function wajibAdmin(req, res, next) {
  if (req.user.role !== "admin") return res.status(403).json({ error: "Hanya admin yang boleh melakukan ini." });
  next();
}

// Admin boleh mengakses semua nasabah, nasabah hanya datanya sendiri.
function bolehAkses(user, nasabahId) {
  return user.role === "admin" || user.nasabah_id === nasabahId;
}

// --- HEALTH & SUMMARY ---
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    service: "ecobank-backend",
    environment: config.nodeEnv,
    mode: "in-memory-json",
    timestamp: new Date().toISOString(),
  });
});

app.get("/api/summary", (req, res) => {
  const totalPoinTerkumpul = db.setoran.reduce((sum, s) => sum + Number(s.poin_didapat || 0), 0);
  const totalBeratKg = db.setoran.reduce((sum, s) => sum + Number(s.berat_kg || 0), 0);
  const totalSaldoBeredar = db.nasabah.reduce((sum, n) => sum + Number(n.total_poin || 0), 0);

  const perKategori = db.kategori_sampah.map((k) => {
    const rows = db.setoran.filter((s) => s.kategori_id === k.id);
    const kg = Number(rows.reduce((sum, r) => sum + Number(r.berat_kg), 0).toFixed(2));
    return {
      id: k.id,
      jenis: k.jenis,
      poin_per_kg: k.poin_per_kg,
      kode_ikon: k.kode_ikon,
      total_berat_kg: kg,
      total_poin: rows.reduce((sum, r) => sum + Number(r.poin_didapat), 0),
      persen_berat: totalBeratKg > 0 ? Math.round((kg / totalBeratKg) * 100) : 0,
    };
  });

  res.json({
    data: {
      total_poin_terkumpul: totalPoinTerkumpul,
      total_saldo_beredar: totalSaldoBeredar,
      total_sampah_kg: Number(totalBeratKg.toFixed(2)),
      jumlah_nasabah: db.nasabah.length,
      jumlah_setoran: db.setoran.length,
      next_setoran_id: nextId(db.setoran, "SET-", 3),
      per_kategori: perKategori,
    },
  });
});

app.get("/api/team", (req, res) => {
  res.json({ data: teamMembers });
});

// --- AUTH (Register & Login — menggunakan No. HP sesuai Tugas 10) ---
app.post("/api/auth/register", (req, res) => {
  const nama = String(req.body.nama || "").trim();
  const no_hp = String(req.body.no_hp || "").trim();
  const alamat = String(req.body.alamat || "-").trim() || "-";
  const password = String(req.body.password || "");

  if (nama.length < 2 || no_hp.length < 8 || password.length < 6) {
    return res.status(400).json({
      error: "Nama minimal 2 karakter, No. HP minimal 8 digit, dan kata sandi minimal 6 karakter.",
    });
  }
  if (noHpDipakai(no_hp)) {
    return res.status(409).json({ error: "No. HP sudah terdaftar." });
  }

  const nasabahId = nextId(db.nasabah, "NSB-", 3);
  const newNasabah = { id: nasabahId, nama, no_hp, alamat, total_poin: 0 };
  db.nasabah.push(newNasabah);

  const user = {
    id: nextId(db.users, "USR-", 3),
    nama,
    no_hp,
    role: "nasabah",
    nasabah_id: nasabahId,
    password_hash: hashPassword(password),
  };
  db.users.push(user);

  res.status(201).json({
    message: "Registrasi berhasil",
    token: buatSesi(user),
    user: { id: user.id, nama: user.nama, no_hp: user.no_hp, role: user.role, nasabah_id: user.nasabah_id },
  });
});

app.post("/api/auth/login", (req, res) => {
  const no_hp = String(req.body.no_hp || "").trim();
  const password = String(req.body.password || "");

  const user = db.users.find((u) => u.no_hp === no_hp);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: "No. HP atau kata sandi tidak cocok." });
  }

  res.json({
    message: "Login berhasil",
    token: buatSesi(user),
    user: { id: user.id, nama: user.nama, no_hp: user.no_hp, role: user.role, nasabah_id: user.nasabah_id || null },
  });
});

// Semua endpoint di bawah baris ini wajib login (header Authorization: Bearer <token>).
app.use("/api", wajibLogin);

app.post("/api/auth/logout", (req, res) => {
  sesiLogin.delete(req.token);
  res.json({ message: "Logout berhasil" });
});

// --- CRUD NASABAH ---
app.get("/api/nasabah", (req, res) => {
  res.json({ data: db.nasabah.filter((n) => bolehAkses(req.user, n.id)).map(enrichNasabah) });
});

app.post("/api/nasabah", wajibAdmin, (req, res) => {
  const nama = String(req.body.nama || "").trim();
  const no_hp = String(req.body.no_hp || "").trim();
  const alamat = String(req.body.alamat || "-").trim() || "-";
  if (!nama || !no_hp) {
    return res.status(400).json({ error: "Nama dan No. Telepon wajib diisi." });
  }
  if (noHpDipakai(no_hp)) {
    return res.status(409).json({ error: "No. HP sudah terdaftar." });
  }
  const item = {
    id: nextId(db.nasabah, "NSB-", 3),
    nama,
    no_hp,
    alamat,
    total_poin: Math.max(0, Number(req.body.total_poin) || 0),
  };
  db.nasabah.push(item);
  res.status(201).json({ message: "Nasabah berhasil ditambahkan", data: enrichNasabah(item) });
});

app.put("/api/nasabah/:id", wajibAdmin, (req, res) => {
  const item = db.nasabah.find((n) => n.id === req.params.id);
  if (!item) return res.status(404).json({ error: "Nasabah tidak ditemukan." });

  const noHpBaru = String(req.body.no_hp ?? "").trim() || item.no_hp;
  if (normalHp(noHpBaru) !== normalHp(item.no_hp) && noHpDipakai(noHpBaru, item.id)) {
    return res.status(409).json({ error: "No. HP sudah terdaftar." });
  }

  if (req.body.nama !== undefined) item.nama = String(req.body.nama).trim() || item.nama;
  item.no_hp = noHpBaru;
  // Akun login nasabah ikut memakai nama dan No. HP terbaru.
  const akun = db.users.find((u) => u.nasabah_id === item.id);
  if (akun) {
    akun.nama = item.nama;
    akun.no_hp = item.no_hp;
  }
  if (req.body.alamat !== undefined) item.alamat = String(req.body.alamat).trim() || "-";
  if (req.body.total_poin !== undefined && Number.isFinite(Number(req.body.total_poin))) {
    item.total_poin = Math.max(0, Number(req.body.total_poin));
  }
  res.json({ message: "Data nasabah diperbarui", data: enrichNasabah(item) });
});

app.delete("/api/nasabah/:id", wajibAdmin, (req, res) => {
  const idx = db.nasabah.findIndex((n) => n.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Nasabah tidak ditemukan." });
  const [removed] = db.nasabah.splice(idx, 1);
  tandaiIdTerhapus(removed.id);
  // Akun login milik nasabah ini ikut dihapus.
  db.users = db.users.filter((u) => {
    if (u.nasabah_id !== removed.id) return true;
    tandaiIdTerhapus(u.id);
    return false;
  });
  res.json({ message: "Nasabah dihapus", data: removed });
});

// --- CRUD KATEGORI SAMPAH ---
app.get("/api/kategori", (req, res) => {
  res.json({ data: db.kategori_sampah });
});

app.post("/api/kategori", wajibAdmin, (req, res) => {
  const jenis = String(req.body.jenis || "").trim();
  const poin_per_kg = Number(req.body.poin_per_kg);
  const kode_ikon = String(req.body.kode_ikon || "lainnya").trim();

  if (!jenis || !Number.isFinite(poin_per_kg) || poin_per_kg <= 0) {
    return res.status(400).json({ error: "Jenis sampah wajib diisi dan poin per kg harus lebih dari 0." });
  }
  const item = { id: nextId(db.kategori_sampah, "KAT-", 2), jenis, poin_per_kg, kode_ikon };
  db.kategori_sampah.push(item);
  res.status(201).json({ message: "Kategori ditambahkan", data: item });
});

app.put("/api/kategori/:id", wajibAdmin, (req, res) => {
  const item = db.kategori_sampah.find((k) => k.id === req.params.id);
  if (!item) return res.status(404).json({ error: "Kategori tidak ditemukan." });

  if (req.body.jenis !== undefined) item.jenis = String(req.body.jenis).trim() || item.jenis;
  if (req.body.poin_per_kg !== undefined) {
    const val = Number(req.body.poin_per_kg);
    if (!Number.isFinite(val) || val <= 0) {
      return res.status(400).json({ error: "poin_per_kg harus berupa angka > 0." });
    }
    item.poin_per_kg = val;
  }
  if (req.body.kode_ikon !== undefined) item.kode_ikon = String(req.body.kode_ikon).trim() || item.kode_ikon;

  res.json({ message: "Kategori diperbarui", data: item });
});

app.delete("/api/kategori/:id", wajibAdmin, (req, res) => {
  const idx = db.kategori_sampah.findIndex((k) => k.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Kategori tidak ditemukan." });
  const [removed] = db.kategori_sampah.splice(idx, 1);
  tandaiIdTerhapus(removed.id);
  res.json({ message: "Kategori dihapus", data: removed });
});

// --- CRUD SETORAN & HITUNG POIN OTOMATIS ---
app.get("/api/setoran", (req, res) => {
  const list = db.setoran.filter((s) => bolehAkses(req.user, s.nasabah_id)).reverse().map(enrichSetoran);
  res.json({ data: list });
});

app.post("/api/setoran", wajibAdmin, (req, res) => {
  const nasabah_id = String(req.body.nasabah_id || "").trim();
  const kategori_id = String(req.body.kategori_id || "").trim();
  const berat_kg = bulatkanBerat(req.body.berat_kg);
  const tanggal = String(req.body.tanggal || new Date().toISOString().slice(0, 10));

  const nasabah = db.nasabah.find((n) => n.id === nasabah_id);
  const kategori = db.kategori_sampah.find((k) => k.id === kategori_id);

  if (!nasabah) return res.status(404).json({ error: "Nasabah tidak ditemukan." });
  if (!kategori) return res.status(404).json({ error: "Kategori sampah tidak ditemukan." });
  if (!Number.isFinite(berat_kg) || berat_kg <= 0) {
    return res.status(400).json({ error: "Berat (kg) harus berupa angka minimal 0,01." });
  }
  if (!tanggalValid(tanggal)) {
    return res.status(400).json({ error: "Tanggal tidak valid. Gunakan format YYYY-MM-DD." });
  }

  const poin_didapat = Math.round(berat_kg * kategori.poin_per_kg);
  const setoran = {
    id: nextId(db.setoran, "SET-", 3),
    nasabah_id,
    kategori_id,
    berat_kg,
    poin_didapat,
    tanggal,
  };
  db.setoran.push(setoran);
  nasabah.total_poin += poin_didapat;

  res.status(201).json({
    message: `Setoran ${setoran.id} tercatat (+${poin_didapat.toLocaleString("id-ID")} poin)`,
    data: enrichSetoran(setoran),
    nasabah_total_poin: nasabah.total_poin,
  });
});

app.put("/api/setoran/:id", wajibAdmin, (req, res) => {
  const setoran = db.setoran.find((s) => s.id === req.params.id);
  if (!setoran) return res.status(404).json({ error: "Riwayat setoran tidak ditemukan." });

  const oldNasabah = db.nasabah.find((n) => n.id === setoran.nasabah_id);
  const oldPoin = setoran.poin_didapat;

  const newNasabahId = req.body.nasabah_id !== undefined ? String(req.body.nasabah_id).trim() : setoran.nasabah_id;
  const newKategoriId = req.body.kategori_id !== undefined ? String(req.body.kategori_id).trim() : setoran.kategori_id;
  const newBerat = req.body.berat_kg !== undefined ? bulatkanBerat(req.body.berat_kg) : setoran.berat_kg;
  const newTanggal = String(req.body.tanggal ?? "").trim() || setoran.tanggal;

  const newNasabah = db.nasabah.find((n) => n.id === newNasabahId);
  const newKategori = db.kategori_sampah.find((k) => k.id === newKategoriId);

  if (!newNasabah) return res.status(404).json({ error: "Nasabah baru tidak ditemukan." });
  if (!newKategori) return res.status(404).json({ error: "Kategori baru tidak ditemukan." });
  if (!Number.isFinite(newBerat) || newBerat <= 0) {
    return res.status(400).json({ error: "Berat (kg) harus berupa angka minimal 0,01." });
  }
  if (!tanggalValid(newTanggal)) {
    return res.status(400).json({ error: "Tanggal tidak valid. Gunakan format YYYY-MM-DD." });
  }

  const newPoin = Math.round(newBerat * newKategori.poin_per_kg);
  if (oldNasabah) {
    const saldoBaru = saldoSetelahKoreksi(oldNasabah, oldPoin, oldNasabah === newNasabah ? newPoin : 0);
    if (saldoBaru < 0) {
      return res.status(409).json({ error: pesanPoinSudahDitukar(setoran, oldNasabah) });
    }
    oldNasabah.total_poin = saldoBaru;
  }
  if (oldNasabah !== newNasabah) newNasabah.total_poin += newPoin;
  setoran.nasabah_id = newNasabahId;
  setoran.kategori_id = newKategoriId;
  setoran.berat_kg = newBerat;
  setoran.poin_didapat = newPoin;
  setoran.tanggal = newTanggal;

  res.json({ message: `Setoran ${setoran.id} diperbarui dan poin disesuaikan`, data: enrichSetoran(setoran) });
});

app.delete("/api/setoran/:id", wajibAdmin, (req, res) => {
  const idx = db.setoran.findIndex((s) => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Setoran tidak ditemukan." });

  const target = db.setoran[idx];
  const nasabah = db.nasabah.find((n) => n.id === target.nasabah_id);
  if (nasabah) {
    const saldoBaru = saldoSetelahKoreksi(nasabah, target.poin_didapat);
    if (saldoBaru < 0) {
      return res.status(409).json({ error: pesanPoinSudahDitukar(target, nasabah) });
    }
    nasabah.total_poin = saldoBaru;
  }
  const [removed] = db.setoran.splice(idx, 1);
  tandaiIdTerhapus(removed.id);
  res.json({ message: `Setoran ${removed.id} dihapus dan poin disesuaikan`, data: removed });
});

// --- TUKAR POIN NASABAH ---
app.get("/api/penukaran", (req, res) => {
  res.json({ data: db.penukaran.filter((p) => bolehAkses(req.user, p.nasabah_id)).reverse() });
});

app.post("/api/tukar-poin", (req, res) => {
  const nasabah_id = String(req.body.nasabah_id || "").trim();
  const tujuan = String(req.body.tujuan || "Tunai Langsung (1 Poin = Rp 1)").trim();
  const jumlah_poin = Math.round(Number(req.body.jumlah_poin));

  if (!bolehAkses(req.user, nasabah_id)) {
    return res.status(403).json({ error: "Anda hanya bisa menukar poin milik sendiri." });
  }
  const nasabah = db.nasabah.find((n) => n.id === nasabah_id);
  if (!nasabah) return res.status(404).json({ error: "Nasabah tidak ditemukan." });
  if (!Number.isFinite(jumlah_poin) || jumlah_poin <= 0) {
    return res.status(400).json({ error: "Jumlah poin penukaran harus lebih dari 0." });
  }
  if (nasabah.total_poin < jumlah_poin) {
    return res.status(400).json({
      error: `Saldo poin tidak cukup. Saldo ${nasabah.nama}: ${nasabah.total_poin.toLocaleString("id-ID")} poin.`,
    });
  }

  nasabah.total_poin -= jumlah_poin;
  const tx = {
    id: nextId(db.penukaran, "TKR-", 3),
    nasabah_id,
    nasabah_nama: nasabah.nama,
    tujuan,
    jumlah_poin,
    sisa_poin: nasabah.total_poin,
    tanggal: new Date().toISOString().slice(0, 10),
  };
  db.penukaran.push(tx);

  res.status(201).json({
    message: `Penukaran ${jumlah_poin.toLocaleString("id-ID")} poin berhasil (${tx.id})`,
    data: tx,
  });
});

app.use((req, res) => {
  res.status(404).json({ error: `Endpoint ${req.method} ${req.path} tidak ditemukan.` });
});

if (config.isProduction && config.adminPassword === "admin123") {
  console.warn("[PERINGATAN] ADMIN_PASSWORD masih memakai nilai default di lingkungan production. Segera ubah melalui environment variable.");
}

app.listen(PORT, HOST, () => {
  console.log(
    `EcoBank Backend API berjalan di http://${HOST === "0.0.0.0" ? "localhost" : HOST}:${PORT} ` +
      `(env: ${config.nodeEnv}, cors: ${CORS_ORIGIN}, sessionTTL: ${config.sessionTtlHours}h, mode: in-memory JSON)`
  );
});
