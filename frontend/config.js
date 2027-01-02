// Konfigurasi runtime EcoBank front-end — dibentuk dari environment variables (.env).
// Jangan meletakkan secret/kredensial sensitif di file ini karena dikirim ke browser.
window.ECOBANK_CONFIG = Object.freeze({
  "APP_ENV": "development",
  "API_BASE_URL": "http://localhost:3000",
  "API_TIMEOUT_MS": 8000,
  "ENABLE_DEMO_FALLBACK": true
});
