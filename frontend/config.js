// Ganti URL di bawah jika backend Node.js sudah di-deploy ke domain HTTPS publik.
// Saat diakses secara lokal, frontend otomatis memanggil http://localhost:3000.
// Saat diakses di Vercel tanpa backend publik, frontend beralih ke mode demo in-memory
// supaya seluruh antarmuka dan alur CRUD tetap dapat diuji dengan lancar.
window.ECOBANK_CONFIG = {
  API_BASE_URL:
    window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
      ? "http://localhost:3000"
      : "",
};
