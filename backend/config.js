const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");

// Muat konfigurasi environment sesuai prinsip Twelve-Factor App (Factor III: Config).
// Urutan prioritas (tertinggi -> terendah):
// 1. OS environment variables yang diberikan langsung saat menjalankan proses
// 2. File .env (lokal, tidak di-commit ke Git)
// 3. File .env.<NODE_ENV> (opsional per lingkungan, mis. .env.development)
const envFiles = [
  path.resolve(__dirname, ".env"),
  ...(process.env.NODE_ENV ? [path.resolve(__dirname, `.env.${process.env.NODE_ENV}`)] : []),
];

for (const envPath of envFiles) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath, override: false });
  }
}

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function parsePositiveNumber(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function parseBoolean(value, fallback) {
  if (value === undefined || value === null || value === "") return fallback;
  const normalized = String(value).trim().toLowerCase();
  if (["true", "1", "yes", "on"].includes(normalized)) return true;
  if (["false", "0", "no", "off"].includes(normalized)) return false;
  return fallback;
}

const nodeEnv = String(process.env.NODE_ENV || "development").trim();
const sessionTtlHours = parsePositiveNumber(process.env.SESSION_TTL_HOURS, 8);

const config = Object.freeze({
  nodeEnv,
  isProduction: nodeEnv === "production",
  host: String(process.env.HOST || "0.0.0.0").trim(),
  port: parsePositiveInt(process.env.PORT, 3000),
  corsOrigin: String(process.env.CORS_ORIGIN || "*").trim(),
  sessionTtlHours,
  sessionTtlMs: Math.round(sessionTtlHours * 60 * 60 * 1000),
  adminNoHp: String(process.env.ADMIN_NO_HP || "08000000000").trim(),
  adminPassword: String(process.env.ADMIN_PASSWORD || "admin123"),
  demoNasabahNoHp: String(process.env.DEMO_NASABAH_NO_HP || "08123456789").trim(),
  demoNasabahPassword: String(process.env.DEMO_NASABAH_PASSWORD || "budi123"),
  logRequests: parseBoolean(process.env.LOG_REQUESTS, nodeEnv !== "production"),
});

module.exports = config;
