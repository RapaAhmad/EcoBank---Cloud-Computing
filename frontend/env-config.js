const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");

// Muat konfigurasi environment front-end sesuai prinsip Twelve-Factor App (Factor III: Config).
// Prioritas: OS environment variables > .env > .env.<APP_ENV> > nilai default development.
const activeEnv = process.env.APP_ENV || process.env.NODE_ENV;
const envFiles = [
  path.resolve(__dirname, ".env"),
  ...(activeEnv ? [path.resolve(__dirname, `.env.${activeEnv}`)] : []),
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

function parseBoolean(value, fallback) {
  if (value === undefined || value === null || value === "") return fallback;
  const normalized = String(value).trim().toLowerCase();
  if (["true", "1", "yes", "on"].includes(normalized)) return true;
  if (["false", "0", "no", "off"].includes(normalized)) return false;
  return fallback;
}

function normalizeBaseUrl(rawUrl) {
  return String(rawUrl || "").trim().replace(/\/+$/, "");
}

function resolveApiBaseUrl() {
  if (process.env.API_BASE_URL !== undefined) {
    return normalizeBaseUrl(process.env.API_BASE_URL);
  }
  // Saat di-deploy statis di Vercel tanpa API_BASE_URL, tetap masuk Mode Demo Statis.
  if (process.env.VERCEL) {
    return "";
  }
  return "http://localhost:3000";
}

function getServerConfig() {
  const appEnv = String(process.env.APP_ENV || process.env.NODE_ENV || "development").trim();
  return Object.freeze({
    appEnv,
    host: String(process.env.HOST || "0.0.0.0").trim(),
    port: parsePositiveInt(process.env.PORT, 5500),
  });
}

// Hanya ekspor konfigurasi publik yang aman dikonsumsi browser (tidak pernah mengirim secret).
function getClientConfig() {
  const appEnv = String(process.env.APP_ENV || process.env.NODE_ENV || "development").trim();
  return Object.freeze({
    APP_ENV: appEnv,
    API_BASE_URL: resolveApiBaseUrl(),
    API_TIMEOUT_MS: parsePositiveInt(process.env.API_TIMEOUT_MS, 8000),
    ENABLE_DEMO_FALLBACK: parseBoolean(process.env.ENABLE_DEMO_FALLBACK, true),
  });
}

function renderClientConfigScript(clientConfig = getClientConfig()) {
  return (
    "// Konfigurasi runtime EcoBank front-end — dibentuk dari environment variables (.env).\n" +
    "// Jangan meletakkan secret/kredensial sensitif di file ini karena dikirim ke browser.\n" +
    `window.ECOBANK_CONFIG = Object.freeze(${JSON.stringify(clientConfig, null, 2)});\n`
  );
}

module.exports = {
  getServerConfig,
  getClientConfig,
  renderClientConfigScript,
};
