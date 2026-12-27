// Dimuat di <head> sebelum halaman digambar supaya tema tidak berkedip.
// Bawaan: gelap. Pilihan pengguna disimpan di localStorage.
(function () {
  const KEY = "ecobank_theme";
  const root = document.documentElement;

  function simpanan() {
    try {
      return localStorage.getItem(KEY);
    } catch {
      return null;
    }
  }

  function perbaruiTombol() {
    const terang = root.dataset.theme === "light";
    const label = terang ? "Mode gelap" : "Mode terang";
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.setAttribute("aria-label", `Ganti ke ${label.toLowerCase()}`);
      btn.querySelector("[data-theme-icon]").textContent = terang ? "dark_mode" : "light_mode";
      btn.querySelector("[data-theme-label]").textContent = label;
    });
  }

  root.dataset.theme = simpanan() === "light" ? "light" : "dark";

  document.addEventListener("DOMContentLoaded", () => {
    perbaruiTombol();
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
        try {
          localStorage.setItem(KEY, root.dataset.theme);
        } catch {}
        perbaruiTombol();
      });
    });
  });
})();
