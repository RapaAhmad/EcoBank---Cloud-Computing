(function () {
  const RUNTIME_CONFIG = window.ECOBANK_CONFIG || {};
  const API_BASE = String(RUNTIME_CONFIG.API_BASE_URL || "").replace(/\/+$/, "");
  const API_TIMEOUT_MS = Number(RUNTIME_CONFIG.API_TIMEOUT_MS) || 8000;
  const ENABLE_DEMO_FALLBACK = RUNTIME_CONFIG.ENABLE_DEMO_FALLBACK !== false;

  // Initial demo data mirroring backend & Tugas 9-10 (digunakan bila backend tidak aktif / di Vercel statis).
  // Total berat awal: 17,5 kg | Total poin awal: 45.000 poin | 4 Nasabah | 5 Transaksi
  const demoState = {
    nasabah: [
      { id: "NSB-001", nama: "Budi Santoso", no_hp: "08123456789", alamat: "Jl. Melati No. 14", total_poin: 15000 },
      { id: "NSB-002", nama: "Siti Rahmawati", no_hp: "08129876543", alamat: "Jl. Kenanga No. 8", total_poin: 8000 },
      { id: "NSB-003", nama: "Rina Maharani", no_hp: "08134567890", alamat: "Jl. Anggrek No. 22", total_poin: 12000 },
      { id: "NSB-004", nama: "Dewi Lestari", no_hp: "08156789012", alamat: "Jl. Mawar No. 5", total_poin: 10000 },
    ],
    kategori: [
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
    team: [
      { nama: "Muhammad Azmi Najib Gunawan", nim: "103012400090" },
      { nama: "Hafidz Akbar Fazlullah", nim: "103012430015" },
      { nama: "Rafa Ahmad Aulia", nim: "103012400169" },
      { nama: "Yafi Alifudin Pranaja", nim: "103012400222" },
    ],
  };

  const MONTHS_ID = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

  let onlineMode = false;
  let isNasabah = false; // nasabah login ke backend: hanya melihat data sendiri
  let state = {
    nasabah: [],
    kategori: [],
    setoran: [],
    penukaran: [],
  };

  // ---------- DOM HELPERS ----------
  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (k === "class") node.className = v;
        else if (k === "text") node.textContent = v;
        else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
        else node.setAttribute(k, v);
      }
    }
    for (const child of children) {
      if (child === null || child === undefined) continue;
      node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
    }
    return node;
  }

  function svgWasteIcon(kind) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", "w-6 h-6");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.75");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");

    const paths = {
      plastik: [
        '<path d="M10 2h4v3l2 3v12a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V8l2-3V2Z"></path>',
        '<path d="M8 12h8"></path>',
        '<path d="M8 16h8"></path>',
      ],
      kardus: [
        '<path d="M3 7l9-4 9 4v10l-9 4-9-4V7Z"></path>',
        '<path d="M3 7l9 4 9-4"></path>',
        '<path d="M12 11v10"></path>',
      ],
      kertas: [
        '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"></path>',
        '<path d="M14 2v6h6"></path>',
        '<path d="M8 13h8"></path>',
        '<path d="M8 17h6"></path>',
      ],
      logam: [
        '<rect x="7" y="4" width="10" height="16" rx="2"></rect>',
        '<path d="M7 8h10"></path>',
        '<path d="M7 16h10"></path>',
        '<path d="M10 2h4"></path>',
      ],
      lainnya: [
        '<circle cx="12" cy="12" r="9"></circle>',
        '<path d="M12 8v8"></path>',
        '<path d="M8 12h8"></path>',
      ],
    };
    svg.innerHTML = (paths[kind] || paths.lainnya).join("");
    return svg;
  }

  function fmt(num) {
    return Number(num || 0).toLocaleString("id-ID");
  }

  function fmtKg(num) {
    return `${Number(num || 0).toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 2 })} kg`;
  }

  function fmtTanggal(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return iso || "-";
    const [y, m, d] = iso.slice(0, 10).split("-");
    return `${parseInt(d, 10)} ${MONTHS_ID[parseInt(m, 10) - 1] || m} ${y}`;
  }

  let toastTimer = null;
  function showToast(msg, type = "success") {
    const t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg;
    t.className = `ecobank-toast show ${type}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      t.className = "ecobank-toast";
    }, 3200);
  }

  async function apiRequest(path, options = {}) {
    const token = getSavedUser()?.token;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
    try {
      const res = await fetch(`${API_BASE}${path}`, {
        ...options,
        signal: options.signal || controller.signal,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(options.headers || {}),
        },
      });
      const body = await res.json().catch(() => ({}));
      if (res.status === 401 && path !== "/api/auth/login") {
        // Token tidak ada, kedaluwarsa, atau backend baru di-restart.
        clearSession();
        window.location.replace("auth.html#sesi-berakhir");
      }
      if (!res.ok) throw new Error(body.error || `HTTP ${res.status}`);
      return body;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  function setStatusBadge(isOnline) {
    const badge = document.getElementById("api-status");
    if (!badge) return;
    if (isOnline) {
      badge.textContent = "API Online (HTTP)";
      badge.className = "api-badge online";
    } else {
      badge.textContent = ENABLE_DEMO_FALLBACK ? "Mode Demo Statis" : "API Offline";
      badge.className = "api-badge";
    }
  }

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

  function cekNoHpDemo(no_hp, kecualiId) {
    if (state.nasabah.some((x) => x.id !== kecualiId && normalHp(x.no_hp) === normalHp(no_hp))) {
      throw new Error("No. HP sudah terdaftar.");
    }
  }

  function nextId(arr, prefix, padLen = 3) {
    let max = idTerhapus[prefix] || 0;
    arr.forEach((it) => {
      const m = String(it.id || "").match(/(\d+)$/);
      if (m) {
        const n = parseInt(m[1], 10);
        if (!Number.isNaN(n) && n > max) max = n;
      }
    });
    return `${prefix}${String(max + 1).padStart(padLen, "0")}`;
  }

  function enrichDemoSetoran(s) {
    const n = state.nasabah.find((x) => x.id === s.nasabah_id);
    const k = state.kategori.find((x) => x.id === s.kategori_id);
    return {
      ...s,
      nasabah_nama: n ? n.nama : "(Nasabah dihapus)",
      kategori_jenis: k ? k.jenis : "(Kategori dihapus)",
      kode_ikon: k ? k.kode_ikon : "lainnya",
    };
  }

  function enrichDemoNasabah(n) {
    const totalBerat = state.setoran
      .filter((s) => s.nasabah_id === n.id)
      .reduce((sum, s) => sum + Number(s.berat_kg || 0), 0);
    return {
      ...n,
      alamat: n.alamat || "-",
      total_berat_kg: Number(totalBerat.toFixed(2)),
    };
  }

  function getSavedUser() {
    try {
      const raw = sessionStorage.getItem("ecobank_user") || localStorage.getItem("ecobank_user");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function clearSession() {
    sessionStorage.removeItem("ecobank_user");
    localStorage.removeItem("ecobank_user");
  }

  function initSidebarChrome() {
    const sidebar = document.getElementById("app-sidebar");
    const backdrop = document.getElementById("sidebar-backdrop");
    const openBtn = document.getElementById("mobile-menu-btn");
    const closeBtn = document.getElementById("mobile-menu-close");

    function closeDrawer() {
      sidebar?.classList.add("-translate-x-full");
      backdrop?.classList.add("hidden");
    }

    openBtn?.addEventListener("click", () => {
      sidebar?.classList.remove("-translate-x-full");
      backdrop?.classList.remove("hidden");
    });
    closeBtn?.addEventListener("click", closeDrawer);
    backdrop?.addEventListener("click", closeDrawer);

    // Populate user info in sidebar footer
    const user = getSavedUser();
    const avatarEl = document.getElementById("sidebar-user-avatar");
    const nameEl = document.getElementById("sidebar-user-name");
    const subEl = document.getElementById("sidebar-user-sub");
    const authAction = document.getElementById("sidebar-auth-action");
    const authLabel = document.getElementById("sidebar-auth-label");

    if (user && nameEl && subEl && avatarEl) {
      const initials = String(user.nama || "AD")
        .split(" ")
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() || "")
        .join("");
      avatarEl.textContent = initials || "EB";
      nameEl.textContent = user.nama;
      subEl.textContent = user.role === "admin" ? "Admin Pengelola" : "Nasabah EcoBank";
      if (authLabel) authLabel.textContent = "Keluar";
      authAction?.addEventListener("click", async (e) => {
        e.preventDefault();
        if (onlineMode && user.token) await apiRequest("/api/auth/logout", { method: "POST" }).catch(() => {});
        clearSession();
        window.location.href = "auth.html";
      });
    } else if (authLabel) {
      authLabel.textContent = "Masuk / Daftar";
    }

    return closeDrawer;
  }

  async function checkBackend() {
    if (!API_BASE) {
      onlineMode = false;
      setStatusBadge(false);
      return false;
    }
    try {
      await apiRequest("/api/health");
      onlineMode = true;
      setStatusBadge(true);
      return true;
    } catch {
      onlineMode = false;
      setStatusBadge(false);
      return false;
    }
  }

  async function loadAllData() {
    if (onlineMode) {
      const [nRes, kRes, sRes, pRes, sumRes] = await Promise.all([
        apiRequest("/api/nasabah"),
        apiRequest("/api/kategori"),
        apiRequest("/api/setoran"),
        apiRequest("/api/penukaran"),
        apiRequest("/api/summary"),
      ]);
      state.nasabah = nRes.data;
      state.kategori = kRes.data;
      state.setoran = sRes.data;
      state.penukaran = pRes.data;
      state.nextSetoranId = sumRes.data.next_setoran_id;
    } else if (!ENABLE_DEMO_FALLBACK) {
      showToast("Backend API tidak dapat dijangkau. Periksa API_BASE_URL di konfigurasi environment.", "error");
    } else {
      if (state.nasabah.length === 0) {
        state.nasabah = demoState.nasabah.map((x) => ({ ...x }));
        state.kategori = demoState.kategori.map((x) => ({ ...x }));
        state.setoran = demoState.setoran.map((x) => ({ ...x })).reverse();
        state.penukaran = [];
      }
      state.setoran = state.setoran.map(enrichDemoSetoran);
      state.nasabah = state.nasabah.map(enrichDemoNasabah);
    }
  }

  // ---------- NAVIGATION (with hash routing) ----------
  const VALID_VIEWS = ["dashboard", "setoran", "riwayat", "nasabah", "kategori", "tukar"];
  const ADMIN_VIEWS = ["setoran", "nasabah"];
  const ACTIVE_NAV_CLASSES =
    "nav-item flex items-center gap-gutter-md px-3 py-2.5 rounded bg-light-on-surface text-light-surface font-label text-label-lg w-full text-left";
  const IDLE_NAV_CLASSES =
    "nav-item flex items-center gap-gutter-md px-3 py-2.5 rounded text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface font-label text-label-lg transition-colors duration-state-change w-full text-left";

  const VIEW_TITLES = {
    dashboard: "Admin Dashboard — EcoBank",
    setoran: "Catat Setoran — EcoBank",
    riwayat: "Riwayat Setoran — EcoBank",
    nasabah: "Data Nasabah — EcoBank",
    kategori: "Kategori Sampah — EcoBank",
    tukar: "Tukar Poin — EcoBank",
  };

  function switchView(viewName, closeDrawer, pushHash = true) {
    const allowed = VALID_VIEWS.includes(viewName) && !(isNasabah && ADMIN_VIEWS.includes(viewName));
    const view = allowed ? viewName : "dashboard";
    document.querySelectorAll(".view-section").forEach((s) => s.classList.remove("active"));
    document.getElementById(`view-${view}`)?.classList.add("active");

    document.querySelectorAll(".nav-item[data-view]").forEach((btn) => {
      const isActive = btn.dataset.view === view;
      btn.className = isActive ? ACTIVE_NAV_CLASSES : IDLE_NAV_CLASSES;
      if (isActive) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    });

    document.title = isNasabah && view === "dashboard" ? "Dashboard Nasabah — EcoBank" : VIEW_TITLES[view] || "EcoBank";
    if (pushHash && window.location.hash !== `#${view}`) {
      history.replaceState(null, "", `#${view}`);
    }
    if (closeDrawer) closeDrawer();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ---------- MODAL HELPERS ----------
  const modalBackdrop = document.getElementById("modal-backdrop");
  const modalForm = document.getElementById("modal-form");
  const modalTitle = document.getElementById("modal-title");
  let currentModalSubmit = null;

  const INPUT_CLS =
    "w-full px-gutter-md py-2.5 rounded bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none";

  function openModal(title, fieldNodes, onSubmit) {
    if (!modalBackdrop || !modalForm) return;
    modalTitle.textContent = title;
    modalForm.innerHTML = "";
    fieldNodes.forEach((n) => modalForm.appendChild(n));
    const actions = el(
      "div",
      { class: "flex items-center justify-end gap-gutter-sm pt-2 border-t border-light-surface-container mt-1" },
      el("button", {
        type: "button",
        class: "px-gutter-lg py-2.5 rounded bg-eco-tint text-light-on-secondary-container border border-light-outline-variant font-label text-label-sm hover:bg-eco-tint-strong transition-colors duration-state-change",
        text: "Batal",
        onClick: closeModal,
      }),
      el("button", {
        type: "submit",
        class: "px-gutter-lg py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container transition-colors duration-state-change",
        text: "Simpan",
      })
    );
    modalForm.appendChild(actions);
    currentModalSubmit = onSubmit;
    modalBackdrop.classList.add("open");
  }

  function closeModal() {
    modalBackdrop?.classList.remove("open");
    currentModalSubmit = null;
  }

  if (modalForm) {
    modalForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!currentModalSubmit) return;
      try {
        await currentModalSubmit(new FormData(modalForm));
        closeModal();
      } catch (err) {
        showToast(err.message || "Gagal menyimpan data", "error");
      }
    });
    document.getElementById("modal-close")?.addEventListener("click", closeModal);
    modalBackdrop?.addEventListener("click", (e) => {
      if (e.target === modalBackdrop) closeModal();
    });
  }

  function buildField(label, inputEl) {
    return el(
      "label",
      { class: "flex flex-col gap-gutter-xs w-full" },
      el("span", { class: "font-label text-label-sm text-light-on-surface", text: label }),
      inputEl
    );
  }

  function actionBtnPair(editLabel, onEdit, delLabel, onDel, fullWidth = false) {
    const w = fullWidth ? "flex-1 " : "";
    return el(
      "div",
      { class: fullWidth ? "flex items-center gap-gutter-xs w-full" : "inline-flex items-center gap-gutter-xs" },
      el("button", {
        type: "button",
        "aria-label": editLabel,
        class: `${w}px-3 py-1.5 rounded-sm bg-eco-tint text-light-on-secondary-container font-label text-label-sm hover:bg-eco-tint-strong transition-colors duration-state-change`,
        text: "Edit",
        onClick: onEdit,
      }),
      el("button", {
        type: "button",
        "aria-label": delLabel,
        class: `${w}px-3 py-1.5 rounded-sm bg-light-error-container text-light-on-error-container font-label text-label-sm hover:bg-light-error hover:text-light-on-error transition-colors duration-state-change`,
        text: "Hapus",
        onClick: onDel,
      })
    );
  }

  // ---------- RENDERERS ----------
  function renderAll() {
    const totalSaldoBeredar = state.nasabah.reduce((s, n) => s + Number(n.total_poin || 0), 0);
    const totalBerat = state.setoran.reduce((s, r) => s + Number(r.berat_kg || 0), 0);

    const kpiPoin = document.getElementById("kpi-poin");
    if (kpiPoin) kpiPoin.textContent = fmt(totalSaldoBeredar);
    const kpiBerat = document.getElementById("kpi-berat");
    if (kpiBerat) kpiBerat.textContent = fmtKg(totalBerat);
    const kpiNasabah = document.getElementById("kpi-nasabah");
    if (kpiNasabah) kpiNasabah.textContent = fmt(state.nasabah.length);

    const nextSetoranPill = document.getElementById("next-setoran-pill");
    if (nextSetoranPill) {
      nextSetoranPill.textContent = `ID Berikutnya: ${(onlineMode && state.nextSetoranId) || nextId(state.setoran, "SET-", 3)}`;
    }

    // Category aggregation
    const catTotals = state.kategori.map((k) => {
      const rows = state.setoran.filter((s) => s.kategori_id === k.id);
      const berat = Number(rows.reduce((a, b) => a + Number(b.berat_kg || 0), 0).toFixed(2));
      const pct = totalBerat > 0 ? Math.round((berat / totalBerat) * 100) : 0;
      return { ...k, berat, pct };
    });

    // Dashboard 2x2 Category Tiles (Stitch)
    const dashTiles = document.getElementById("dashboard-category-tiles");
    if (dashTiles) {
      dashTiles.innerHTML = "";
      catTotals.slice(0, 4).forEach((k) => {
        dashTiles.appendChild(
          el(
            "div",
            { class: "rounded bg-light-surface-container-low px-3 py-2.5 flex items-center gap-3 min-w-0" },
            el("div", { class: "w-10 h-10 shrink-0 rounded-full bg-eco-tint text-light-primary flex items-center justify-center" }, svgWasteIcon(k.kode_ikon)),
            el(
              "div",
              { class: "min-w-0" },
              el("p", { class: "font-label text-label-lg text-light-on-surface truncate", title: k.jenis, text: k.jenis }),
              el("p", { class: "font-mono text-body-sm text-light-on-surface-variant tabular-nums", text: `${fmt(k.poin_per_kg)} poin/kg` })
            )
          )
        );
      });
    }

    // Dashboard Horizontal Weight Breakdown Bars (Stitch)
    const bdSub = document.getElementById("dashboard-breakdown-sub");
    const bdTotal = document.getElementById("dashboard-breakdown-total");
    if (bdSub) bdSub.textContent = "Porsi tiap kategori dari total";
    if (bdTotal) bdTotal.textContent = fmtKg(totalBerat);

    const breakdown = document.getElementById("dashboard-breakdown");
    if (breakdown) {
      breakdown.innerHTML = "";
      if (catTotals.length === 0) {
        breakdown.appendChild(el("p", { class: "text-body-sm text-light-on-surface-variant", text: "Belum ada kategori sampah." }));
      } else {
        catTotals.forEach((c) => {
          breakdown.appendChild(
            el(
              "div",
              { class: "flex flex-col gap-gutter-xs" },
              el(
                "div",
                { class: "flex items-center justify-between gap-2" },
                el("span", { class: "font-label text-label-lg text-light-on-surface", text: c.jenis }),
                el("span", { class: "font-mono text-mono-sm text-light-on-surface-variant tabular-nums", text: `${fmtKg(c.berat)} (${c.pct}%)` })
              ),
              el(
                "div",
                { class: "w-full h-1.5 rounded-full bg-light-surface-container-highest overflow-hidden" },
                el("div", { class: `h-full rounded-full bg-light-primary transition-all duration-300`, style: `width: ${c.pct}%;` })
              )
            )
          );
        });
      }
    }

    // Dashboard Recent Deposits Table (Stitch: ID, Nasabah, Kategori, Berat, Poin)
    const recentBody = document.getElementById("dashboard-recent-body");
    if (recentBody) {
      recentBody.innerHTML = "";
      const top = state.setoran.slice(0, 5);
      if (top.length === 0) {
        recentBody.appendChild(
          el("tr", {}, el("td", { colspan: "5", class: "py-8 text-center text-body-md text-light-on-surface-variant", text: "Belum ada transaksi setoran." }))
        );
      } else {
        top.forEach((s) => {
          recentBody.appendChild(
            el(
              "tr",
              { class: "hover:bg-light-surface-container-low/60 transition-colors duration-state-change" },
              el("td", { class: "py-3.5 px-gutter-md font-mono text-mono-sm text-light-on-surface-variant tabular-nums whitespace-nowrap", text: s.id }),
              el("td", { class: "py-3.5 px-gutter-md font-body text-body-md text-light-on-surface whitespace-nowrap", text: s.nasabah_nama }),
              el("td", { class: "py-3.5 px-gutter-md font-body text-body-md text-light-on-surface-variant whitespace-nowrap", text: s.kategori_jenis }),
              el("td", { class: "py-3.5 px-gutter-md font-mono text-mono-sm text-light-on-surface tabular-nums whitespace-nowrap", text: fmtKg(s.berat_kg) }),
              el("td", { class: "py-3.5 px-gutter-md font-mono text-mono-md text-success tabular-nums text-right whitespace-nowrap", text: `+${fmt(s.poin_didapat)}` })
            )
          );
        });
      }
    }

    // Setoran Price List Table
    const priceBody = document.getElementById("pricelist-body");
    if (priceBody) {
      priceBody.innerHTML = "";
      state.kategori.forEach((k) => {
        priceBody.appendChild(
          el(
            "tr",
            {},
            el("td", { class: "py-3.5 px-gutter-md font-body text-body-md text-light-on-surface", text: k.jenis }),
            el("td", { class: "py-3.5 px-gutter-md font-mono text-mono-md text-light-primary tabular-nums text-right", text: fmt(k.poin_per_kg) })
          )
        );
      });
    }

    // Kategori 4-Col Action Cards Grid (Stitch)
    const katCards = document.getElementById("kategori-tiles-full");
    if (katCards) {
      katCards.innerHTML = "";
      catTotals.forEach((k) => {
        katCards.appendChild(
          el(
            "article",
            { class: "h-full bg-light-surface-container-lowest rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md" },
            el(
              "div",
              { class: "flex flex-col gap-gutter-sm" },
              el(
                "div",
                { class: "flex items-center justify-between" },
                el("div", { class: "w-11 h-11 rounded bg-eco-tint text-light-primary flex items-center justify-center" }, svgWasteIcon(k.kode_ikon)),
                el("span", { class: "font-mono text-mono-sm text-light-on-surface-variant", text: k.id })
              ),
              el("h2", { class: "font-headline text-title-md text-light-on-surface", text: k.jenis }),
              el("p", { class: "font-mono text-mono-md text-light-primary tabular-nums", text: `${fmt(k.poin_per_kg)} poin/kg` })
            ),
            el(
              "footer",
              { "data-admin-only": "", class: "flex items-center gap-gutter-xs pt-gutter-sm border-t border-light-surface-container" },
              actionBtnPair(`Edit ${k.id}`, () => openEditKategori(k), `Hapus ${k.id}`, () => handleDeleteKategori(k), true)
            )
          )
        );
      });
    }

    // Kategori Table
    const katBody = document.getElementById("kategori-body");
    if (katBody) {
      katBody.innerHTML = "";
      if (catTotals.length === 0) {
        katBody.appendChild(
          el("tr", {}, el("td", { colspan: "5", class: "py-8 text-center text-body-md text-light-on-surface-variant", text: "Belum ada kategori sampah." }))
        );
      } else {
        catTotals.forEach((k) => {
          katBody.appendChild(
            el(
              "tr",
              { class: "hover:bg-light-surface-container-low/60 transition-colors duration-state-change" },
              el("td", { class: "py-3.5 px-gutter-md font-mono text-mono-sm text-light-on-surface-variant tabular-nums whitespace-nowrap", text: k.id }),
              el("td", { class: "py-3.5 px-gutter-md font-body text-body-md text-light-on-surface whitespace-nowrap", text: k.jenis }),
              el("td", { class: "py-3.5 px-gutter-md font-mono text-mono-sm text-light-on-surface tabular-nums whitespace-nowrap", text: fmtKg(k.berat) }),
              el("td", { class: "py-3.5 px-gutter-md font-mono text-mono-md text-light-primary tabular-nums text-right whitespace-nowrap", text: fmt(k.poin_per_kg) }),
              el("td", { "data-admin-only": "", class: "py-3.5 px-gutter-md text-right whitespace-nowrap" }, actionBtnPair(`Edit ${k.id}`, () => openEditKategori(k), `Hapus ${k.id}`, () => handleDeleteKategori(k)))
            )
          );
        });
      }
    }

    populateSelects();
    renderChartSetoran();
    renderRiwayat();
    renderNasabah();
    renderPenukaran();
    updateSetoranPreview();
    updateTukarPreview();
  }

  // Kelompokkan berat setoran per hari (14 hari) atau per bulan (setahun),
  // berakhir di tanggal setoran terakhir supaya grafik tidak kosong saat lama tidak ada setoran.
  function dataChartSetoran(rentang) {
    const terakhir = state.setoran.reduce((max, s) => (s.tanggal > max ? s.tanggal : max), "");
    if (!terakhir) return null;
    const tahun = terakhir.slice(0, 4);
    const titik = [];
    if (rentang === "bulan") {
      MONTHS_ID.forEach((nama, i) => {
        titik.push({ kunci: `${tahun}-${String(i + 1).padStart(2, "0")}`, label: nama, judul: `${nama} ${tahun}` });
      });
    } else {
      for (let i = 13; i >= 0; i--) {
        const d = new Date(`${terakhir.slice(0, 10)}T00:00:00Z`);
        d.setUTCDate(d.getUTCDate() - i);
        const iso = d.toISOString().slice(0, 10);
        titik.push({ kunci: iso, label: String(d.getUTCDate()), judul: fmtTanggal(iso) });
      }
    }
    titik.forEach((t) => {
      const rows = state.setoran.filter((s) => String(s.tanggal).startsWith(t.kunci));
      t.berat = Number(rows.reduce((a, s) => a + Number(s.berat_kg || 0), 0).toFixed(2));
      t.jumlah = rows.length;
    });
    const sub = rentang === "bulan" ? `Per bulan, tahun ${tahun} (kg)` : `${titik[0].judul} – ${titik[13].judul} (kg)`;
    return { titik, sub };
  }

  function renderChartSetoran() {
    const box = document.getElementById("chart-setoran");
    const sub = document.getElementById("chart-sub");
    if (!box) return;
    box.innerHTML = "";
    const data = dataChartSetoran(document.getElementById("chart-range")?.value);
    if (!data) {
      sub.textContent = "";
      box.appendChild(el("p", { class: "m-auto py-8 text-body-md text-light-on-surface-variant", text: "Belum ada setoran untuk ditampilkan." }));
      return;
    }
    sub.textContent = data.sub;

    // Sumbu 0..maks dengan 4 langkah bulat (1/2/2,5/5 x 10^n)
    const maks = Math.max(...data.titik.map((t) => t.berat));
    const kasar = maks / 4 || 1;
    const pangkat = 10 ** Math.floor(Math.log10(kasar));
    const langkah = [1, 2, 2.5, 5, 10].map((m) => m * pangkat).find((l) => l >= kasar - 1e-9);
    const atas = langkah * 4;

    const plot = el("div", { class: "chart-plot", "aria-hidden": "true" });
    for (let i = 0; i <= 4; i++) {
      plot.appendChild(el("div", { class: "chart-grid", style: `bottom: ${i * 25}%` }, el("span", { text: fmt(langkah * i) })));
    }
    const bars = el("div", { class: "chart-bars" });
    data.titik.forEach((t, i) => {
      const sisi = i < 3 ? " kiri" : i > data.titik.length - 4 ? " kanan" : "";
      bars.appendChild(
        el(
          "div",
          { class: "chart-col" },
          el("div", { class: "chart-bar", style: `height: ${(t.berat / atas) * 100}%` }),
          el(
            "div",
            { class: `chart-tip${sisi}`, style: `bottom: min(${(t.berat / atas) * 100}% + 8px, 100% - 44px)` },
            el("strong", { text: t.judul }),
            el("span", { text: t.jumlah ? `${fmtKg(t.berat)} dari ${t.jumlah} setoran` : "Tidak ada setoran" })
          ),
          el("span", { class: "chart-label", text: t.label })
        )
      );
    });
    plot.appendChild(bars);
    box.appendChild(plot);

    // Versi tabel untuk pembaca layar
    box.appendChild(
      el(
        "table",
        { class: "sr-only" },
        el("caption", { text: `Berat setoran, ${data.sub}` }),
        el("tbody", {}, ...data.titik.map((t) => el("tr", {}, el("th", { scope: "row", text: t.judul }), el("td", { text: fmtKg(t.berat) }))))
      )
    );
  }

  document.getElementById("chart-range")?.addEventListener("change", renderChartSetoran);

  function populateSelects() {
    const setoranNasabah = document.getElementById("setoran-nasabah");
    const setoranKategori = document.getElementById("setoran-kategori");
    const tukarNasabah = document.getElementById("tukar-nasabah");

    if (setoranNasabah) {
      const prev = setoranNasabah.value;
      setoranNasabah.innerHTML = "";
      state.nasabah.forEach((n) => {
        setoranNasabah.appendChild(el("option", { value: n.id, text: `${n.id} — ${n.nama}` }));
      });
      if (prev && state.nasabah.some((n) => n.id === prev)) setoranNasabah.value = prev;
    }

    if (setoranKategori) {
      const prev = setoranKategori.value;
      setoranKategori.innerHTML = "";
      state.kategori.forEach((k) => {
        setoranKategori.appendChild(el("option", { value: k.id, text: `${k.jenis} — ${fmt(k.poin_per_kg)} poin/kg` }));
      });
      if (prev && state.kategori.some((k) => k.id === prev)) setoranKategori.value = prev;
    }

    if (tukarNasabah) {
      const prev = tukarNasabah.value;
      tukarNasabah.innerHTML = "";
      state.nasabah.forEach((n) => {
        tukarNasabah.appendChild(el("option", { value: n.id, text: `${n.id} — ${n.nama} (${fmt(n.total_poin)} Poin)` }));
      });
      if (prev && state.nasabah.some((n) => n.id === prev)) tukarNasabah.value = prev;
    }
  }

  function renderRiwayat() {
    const body = document.getElementById("riwayat-body");
    const countEl = document.getElementById("riwayat-count");
    if (!body) return;
    const q = (document.getElementById("search-riwayat")?.value || "").toLowerCase();
    const rows = state.setoran.filter((s) =>
      `${s.id} ${s.tanggal} ${fmtTanggal(s.tanggal)} ${s.nasabah_nama} ${s.kategori_jenis}`.toLowerCase().includes(q)
    );
    if (countEl) countEl.textContent = `Menampilkan ${rows.length} transaksi`;
    body.innerHTML = "";
    if (rows.length === 0) {
      body.appendChild(
        el("tr", {}, el("td", { colspan: "7", class: "py-8 text-center text-body-md text-light-on-surface-variant", text: "Tidak ada riwayat setoran yang cocok." }))
      );
      return;
    }
    rows.forEach((s) => {
      body.appendChild(
        el(
          "tr",
          { class: "hover:bg-light-surface-container-low/60 transition-colors duration-state-change" },
          el("td", { class: "py-3.5 px-gutter-md font-mono text-mono-sm text-light-on-surface-variant tabular-nums whitespace-nowrap", text: s.id }),
          el("td", { class: "py-3.5 px-gutter-md font-mono text-mono-sm text-light-on-surface-variant tabular-nums whitespace-nowrap", text: fmtTanggal(s.tanggal) }),
          el("td", { class: "py-3.5 px-gutter-md font-body text-body-md text-light-on-surface whitespace-nowrap", text: s.nasabah_nama }),
          el("td", { class: "py-3.5 px-gutter-md font-body text-body-md text-light-on-surface-variant whitespace-nowrap", text: s.kategori_jenis }),
          el("td", { class: "py-3.5 px-gutter-md font-mono text-mono-sm text-light-on-surface tabular-nums whitespace-nowrap", text: fmtKg(s.berat_kg) }),
          el("td", { class: "py-3.5 px-gutter-md font-mono text-mono-md text-success tabular-nums text-right whitespace-nowrap", text: `+${fmt(s.poin_didapat)}` }),
          el("td", { "data-admin-only": "", class: "py-3.5 px-gutter-md text-right whitespace-nowrap" }, actionBtnPair(`Edit ${s.id}`, () => openEditSetoran(s), `Hapus ${s.id}`, () => handleDeleteSetoran(s)))
        )
      );
    });
  }

  function renderNasabah() {
    const body = document.getElementById("nasabah-body");
    const countEl = document.getElementById("nasabah-count");
    if (!body) return;
    const q = (document.getElementById("search-nasabah")?.value || "").toLowerCase();
    const rows = state.nasabah.filter((n) => `${n.id} ${n.nama} ${n.no_hp} ${n.alamat || ""}`.toLowerCase().includes(q));
    if (countEl) countEl.textContent = `${rows.length} Nasabah Terdaftar`;
    body.innerHTML = "";
    if (rows.length === 0) {
      body.appendChild(
        el("tr", {}, el("td", { colspan: "7", class: "py-8 text-center text-body-md text-light-on-surface-variant", text: "Tidak ada nasabah yang cocok." }))
      );
      return;
    }
    rows.forEach((n) => {
      body.appendChild(
        el(
          "tr",
          { class: "hover:bg-light-surface-container-low/60 transition-colors duration-state-change" },
          el("td", { class: "py-3.5 px-gutter-md font-mono text-mono-sm text-light-on-surface-variant tabular-nums whitespace-nowrap", text: n.id }),
          el("td", { class: "py-3.5 px-gutter-md font-body text-body-md text-light-on-surface whitespace-nowrap", text: n.nama }),
          el("td", { class: "py-3.5 px-gutter-md font-mono text-mono-sm text-light-on-surface-variant tabular-nums whitespace-nowrap", text: n.no_hp }),
          el("td", { class: "py-3.5 px-gutter-md font-body text-body-md text-light-on-surface-variant whitespace-nowrap", text: n.alamat || "-" }),
          el("td", { class: "py-3.5 px-gutter-md font-mono text-mono-sm text-light-on-surface tabular-nums whitespace-nowrap", text: fmtKg(n.total_berat_kg || 0) }),
          el("td", { class: "py-3.5 px-gutter-md font-mono text-mono-md text-light-primary tabular-nums text-right whitespace-nowrap", text: fmt(n.total_poin) }),
          el("td", { "data-admin-only": "", class: "py-3.5 px-gutter-md text-right whitespace-nowrap" }, actionBtnPair(`Edit ${n.id}`, () => openEditNasabah(n), `Hapus ${n.id}`, () => handleDeleteNasabah(n)))
        )
      );
    });
  }

  function renderPenukaran() {
    const body = document.getElementById("penukaran-body");
    if (!body) return;
    body.innerHTML = "";
    if (state.penukaran.length === 0) {
      body.appendChild(
        el("tr", {}, el("td", { colspan: "6", class: "py-8 text-center text-body-md text-light-on-surface-variant", text: "Belum ada transaksi penukaran poin." }))
      );
      return;
    }
    state.penukaran.forEach((p) => {
      body.appendChild(
        el(
          "tr",
          { class: "hover:bg-light-surface-container-low/60 transition-colors duration-state-change" },
          el("td", { class: "py-3.5 px-gutter-md font-mono text-mono-sm text-light-on-surface-variant tabular-nums whitespace-nowrap", text: p.id }),
          el("td", { class: "py-3.5 px-gutter-md font-mono text-mono-sm text-light-on-surface-variant tabular-nums whitespace-nowrap", text: fmtTanggal(p.tanggal) }),
          el("td", { class: "py-3.5 px-gutter-md font-body text-body-md text-light-on-surface whitespace-nowrap", text: p.nasabah_nama }),
          el("td", { class: "py-3.5 px-gutter-md whitespace-nowrap" }, el("span", { class: "px-2.5 py-1 rounded-full bg-eco-tint text-light-on-secondary-container font-label text-label-sm", text: p.tujuan })),
          el("td", { class: "py-3.5 px-gutter-md font-mono text-mono-md text-light-error tabular-nums text-right whitespace-nowrap", text: `−${fmt(p.jumlah_poin)}` }),
          el("td", { class: "py-3.5 px-gutter-md font-mono text-mono-sm text-light-on-surface tabular-nums text-right whitespace-nowrap", text: fmt(p.sisa_poin) })
        )
      );
    });
  }

  function updateSetoranPreview() {
    const katId = document.getElementById("setoran-kategori")?.value;
    const berat = Number(document.getElementById("setoran-berat")?.value || 0);
    const kat = state.kategori.find((k) => k.id === katId);
    const rate = kat ? kat.poin_per_kg : 0;
    const total = Math.max(0, Math.round(berat * rate));

    const fEl = document.getElementById("setoran-formula");
    const pEl = document.getElementById("setoran-preview");
    if (fEl) fEl.textContent = `${fmtKg(berat)} × ${fmt(rate)} poin/kg`;
    if (pEl) pEl.textContent = `+${fmt(total)}`;
  }

  function updateTukarPreview() {
    const nid = document.getElementById("tukar-nasabah")?.value;
    const jumlah = Math.round(Number(document.getElementById("tukar-jumlah")?.value || 0));
    const n = state.nasabah.find((x) => x.id === nid);
    const saldo = n ? n.total_poin : 0;
    const sisa = saldo - jumlah;

    const sDisp = document.getElementById("tukar-saldo-display");
    const nDisp = document.getElementById("tukar-nasabah-display");
    const cardSisa = document.getElementById("tukar-sisa-card");
    const detail = document.getElementById("tukar-detail");
    const sisaEl = document.getElementById("tukar-sisa");

    if (sDisp) sDisp.textContent = `${fmt(saldo)} Poin`;
    if (nDisp) {
      nDisp.textContent = n ? `Nasabah terpilih: ${n.nama} (${n.id}) • Setara Rp ${fmt(saldo)}` : "Pilih nasabah";
    }
    if (detail) detail.textContent = `${fmt(saldo)} − ${fmt(jumlah)}`;

    if (sisa >= 0) {
      if (cardSisa) cardSisa.textContent = fmt(sisa);
      if (sisaEl) {
        sisaEl.textContent = fmt(sisa);
        sisaEl.className = "font-mono text-mono-lg text-light-primary tabular-nums";
      }
    } else {
      if (cardSisa) cardSisa.textContent = "Kurang";
      if (sisaEl) {
        sisaEl.textContent = "Saldo kurang";
        sisaEl.className = "font-mono text-mono-md text-light-error tabular-nums";
      }
    }
  }

  // Mode demo: sama dengan aturan backend, koreksi ditolak bila poin setoran sudah ditukar.
  function tarikPoinDemo(setoran, nasabah, poinPengganti = 0) {
    const saldoBaru = nasabah.total_poin - setoran.poin_didapat + poinPengganti;
    if (saldoBaru < 0) {
      throw new Error(
        `Setoran ${setoran.id} tidak bisa diubah/dihapus karena poinnya sudah ditukar. Saldo ${nasabah.nama}: ${fmt(nasabah.total_poin)} poin.`
      );
    }
    nasabah.total_poin = saldoBaru;
  }

  // ---------- CRUD MODALS & HANDLERS ----------
  function openEditSetoran(s) {
    const nSel = el("select", { name: "nasabah_id", class: INPUT_CLS });
    state.nasabah.forEach((n) => nSel.appendChild(el("option", { value: n.id, text: `${n.id} — ${n.nama}` })));
    nSel.value = s.nasabah_id;

    const kSel = el("select", { name: "kategori_id", class: INPUT_CLS });
    state.kategori.forEach((k) => kSel.appendChild(el("option", { value: k.id, text: `${k.jenis} — ${fmt(k.poin_per_kg)}/kg` })));
    kSel.value = s.kategori_id;

    const bIn = el("input", { name: "berat_kg", type: "number", step: "0.1", min: "0.1", required: "true", class: `${INPUT_CLS} font-mono` });
    bIn.value = s.berat_kg;

    const tIn = el("input", { name: "tanggal", type: "date", required: "true", class: INPUT_CLS });
    tIn.value = s.tanggal;

    openModal(
      `Edit Setoran ${s.id}`,
      [buildField("Nasabah", nSel), buildField("Kategori Sampah", kSel), buildField("Berat Sampah (kg)", bIn), buildField("Tanggal Setor", tIn)],
      async (fd) => {
        const payload = {
          nasabah_id: fd.get("nasabah_id"),
          kategori_id: fd.get("kategori_id"),
          berat_kg: Number(fd.get("berat_kg")),
          tanggal: fd.get("tanggal"),
        };
        if (onlineMode) {
          await apiRequest(`/api/setoran/${s.id}`, { method: "PUT", body: JSON.stringify(payload) });
        } else {
          const target = state.setoran.find((x) => x.id === s.id);
          const oldN = state.nasabah.find((x) => x.id === target.nasabah_id);
          const newK = state.kategori.find((x) => x.id === payload.kategori_id);
          const newN = state.nasabah.find((x) => x.id === payload.nasabah_id);
          const newPoin = Math.round(payload.berat_kg * (newK?.poin_per_kg || 0));
          if (oldN) tarikPoinDemo(target, oldN, oldN === newN ? newPoin : 0);
          if (newN && newN !== oldN) newN.total_poin += newPoin;
          Object.assign(target, payload, { poin_didapat: newPoin });
        }
        await loadAllData();
        renderAll();
        showToast(`Setoran ${s.id} berhasil diperbarui`);
      }
    );
  }

  async function handleDeleteSetoran(s) {
    if (!confirm(`Hapus setoran ${s.id} milik ${s.nasabah_nama}? Poin nasabah terkait akan disesuaikan.`)) return;
    try {
      if (onlineMode) {
        await apiRequest(`/api/setoran/${s.id}`, { method: "DELETE" });
      } else {
        const idx = state.setoran.findIndex((x) => x.id === s.id);
        if (idx > -1) {
          const target = state.setoran[idx];
          const n = state.nasabah.find((x) => x.id === target.nasabah_id);
          if (n) tarikPoinDemo(target, n);
          state.setoran.splice(idx, 1);
          tandaiIdTerhapus(target.id);
        }
      }
      await loadAllData();
      renderAll();
      showToast(`Setoran ${s.id} dihapus`);
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  function openEditNasabah(n) {
    const namaIn = el("input", { name: "nama", type: "text", required: "true", placeholder: "Nama lengkap nasabah", class: INPUT_CLS });
    namaIn.value = n ? n.nama : "";
    const hpIn = el("input", { name: "no_hp", type: "tel", required: "true", placeholder: "0812xxxxxxxx", class: `${INPUT_CLS} font-mono` });
    hpIn.value = n ? n.no_hp : "";
    const alamatIn = el("input", { name: "alamat", type: "text", placeholder: "Jl. Melati No. 14", class: INPUT_CLS });
    alamatIn.value = n && n.alamat && n.alamat !== "-" ? n.alamat : "";

    openModal(
      n ? `Edit Nasabah ${n.id}` : "Tambah Nasabah Baru",
      [buildField("Nama Nasabah", namaIn), buildField("No. Telepon", hpIn), buildField("Alamat (opsional)", alamatIn)],
      async (fd) => {
        const payload = {
          nama: String(fd.get("nama")).trim(),
          no_hp: String(fd.get("no_hp")).trim(),
          alamat: String(fd.get("alamat")).trim() || "-",
        };
        if (onlineMode) {
          if (n) await apiRequest(`/api/nasabah/${n.id}`, { method: "PUT", body: JSON.stringify(payload) });
          else await apiRequest("/api/nasabah", { method: "POST", body: JSON.stringify(payload) });
        } else {
          cekNoHpDemo(payload.no_hp, n?.id);
          if (n) Object.assign(n, payload);
          else state.nasabah.push({ id: nextId(state.nasabah, "NSB-", 3), ...payload, total_poin: 0, total_berat_kg: 0 });
        }
        await loadAllData();
        renderAll();
        showToast(n ? `Data nasabah ${n.id} diperbarui` : "Nasabah berhasil ditambahkan");
      }
    );
  }

  async function handleDeleteNasabah(n) {
    if (!confirm(`Hapus nasabah ${n.nama} (${n.id})?`)) return;
    try {
      if (onlineMode) {
        await apiRequest(`/api/nasabah/${n.id}`, { method: "DELETE" });
      } else {
        state.nasabah = state.nasabah.filter((x) => x.id !== n.id);
        tandaiIdTerhapus(n.id);
      }
      await loadAllData();
      renderAll();
      showToast(`Nasabah ${n.nama} dihapus`);
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  function openEditKategori(k) {
    const jenisIn = el("input", { name: "jenis", type: "text", required: "true", placeholder: "Contoh: Kaca Bekas", class: INPUT_CLS });
    jenisIn.value = k ? k.jenis : "";
    const poinIn = el("input", { name: "poin_per_kg", type: "number", min: "100", step: "100", required: "true", class: `${INPUT_CLS} font-mono` });
    poinIn.value = k ? k.poin_per_kg : 2000;
    const ikonSel = el("select", { name: "kode_ikon", class: INPUT_CLS });
    [
      ["plastik", "Botol Plastik"],
      ["kardus", "Kardus"],
      ["kertas", "Kertas"],
      ["logam", "Kaleng / Logam"],
      ["lainnya", "Lainnya"],
    ].forEach(([val, lbl]) => {
      ikonSel.appendChild(el("option", { value: val, text: lbl }));
    });
    ikonSel.value = k ? k.kode_ikon : "lainnya";

    openModal(
      k ? `Edit Kategori ${k.id}` : "Tambah Kategori Sampah",
      [buildField("Nama Kategori", jenisIn), buildField("Nilai Poin per kg", poinIn), buildField("Ikon Kategori", ikonSel)],
      async (fd) => {
        const payload = {
          jenis: String(fd.get("jenis")).trim(),
          poin_per_kg: Number(fd.get("poin_per_kg")),
          kode_ikon: String(fd.get("kode_ikon")),
        };
        if (onlineMode) {
          if (k) await apiRequest(`/api/kategori/${k.id}`, { method: "PUT", body: JSON.stringify(payload) });
          else await apiRequest("/api/kategori", { method: "POST", body: JSON.stringify(payload) });
        } else {
          if (k) Object.assign(k, payload);
          else state.kategori.push({ id: nextId(state.kategori, "KAT-", 2), ...payload });
        }
        await loadAllData();
        renderAll();
        showToast(k ? `Kategori ${k.id} diperbarui` : "Kategori berhasil ditambahkan");
      }
    );
  }

  async function handleDeleteKategori(k) {
    if (!confirm(`Hapus kategori ${k.jenis} (${k.id})?`)) return;
    try {
      if (onlineMode) {
        await apiRequest(`/api/kategori/${k.id}`, { method: "DELETE" });
      } else {
        state.kategori = state.kategori.filter((x) => x.id !== k.id);
        tandaiIdTerhapus(k.id);
      }
      await loadAllData();
      renderAll();
      showToast(`Kategori ${k.jenis} dihapus`);
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  // Sembunyikan kontrol khusus admin. Pembatasan sebenarnya tetap dilakukan backend.
  function applyNasabahMode() {
    isNasabah = true;
    document.body.classList.add("is-nasabah");
    document.title = "Dashboard Nasabah — EcoBank";
    document.querySelectorAll("[data-nasabah-text]").forEach((node) => {
      node.textContent = node.dataset.nasabahText;
    });
  }

  // ---------- INIT DASHBOARD ----------
  async function initDashboard() {
    const closeDrawer = initSidebarChrome();
    await checkBackend();
    if (onlineMode) {
      const user = getSavedUser();
      if (!user?.token) {
        window.location.replace("auth.html");
        return;
      }
      if (user.role !== "admin") applyNasabahMode();
    }
    await loadAllData();
    renderAll();

    const dateIn = document.getElementById("setoran-tanggal");
    if (dateIn && !dateIn.value) dateIn.value = new Date().toISOString().slice(0, 10);

    // Handle initial hash navigation (e.g. from team.html back to index.html#riwayat)
    const initialHash = window.location.hash.replace("#", "");
    if (initialHash && VALID_VIEWS.includes(initialHash)) {
      switchView(initialHash, closeDrawer, false);
    }

    document.querySelectorAll(".nav-item[data-view]").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.view, closeDrawer));
    });
    document.querySelectorAll("[data-go]").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.go, closeDrawer));
    });
    window.addEventListener("hashchange", () => {
      const h = window.location.hash.replace("#", "");
      if (VALID_VIEWS.includes(h)) switchView(h, closeDrawer, false);
    });

    document.getElementById("setoran-kategori")?.addEventListener("change", updateSetoranPreview);
    document.getElementById("setoran-berat")?.addEventListener("input", updateSetoranPreview);
    document.getElementById("btn-reset-setoran")?.addEventListener("click", () => {
      setTimeout(() => {
        if (dateIn) dateIn.value = new Date().toISOString().slice(0, 10);
        updateSetoranPreview();
      }, 15);
    });

    document.getElementById("tukar-nasabah")?.addEventListener("change", updateTukarPreview);
    document.getElementById("tukar-jumlah")?.addEventListener("input", updateTukarPreview);
    document.getElementById("search-riwayat")?.addEventListener("input", renderRiwayat);
    document.getElementById("search-nasabah")?.addEventListener("input", renderNasabah);
    document.getElementById("btn-add-nasabah")?.addEventListener("click", () => openEditNasabah(null));
    document.getElementById("btn-add-kategori")?.addEventListener("click", () => openEditKategori(null));

    document.getElementById("form-setoran")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const payload = {
        nasabah_id: document.getElementById("setoran-nasabah").value,
        kategori_id: document.getElementById("setoran-kategori").value,
        berat_kg: Number(document.getElementById("setoran-berat").value),
        tanggal: document.getElementById("setoran-tanggal").value,
      };
      try {
        if (onlineMode) {
          const res = await apiRequest("/api/setoran", { method: "POST", body: JSON.stringify(payload) });
          showToast(res.message);
        } else {
          const k = state.kategori.find((x) => x.id === payload.kategori_id);
          const n = state.nasabah.find((x) => x.id === payload.nasabah_id);
          const poin = Math.round(payload.berat_kg * (k?.poin_per_kg || 0));
          const newId = nextId(state.setoran, "SET-", 3);
          state.setoran.unshift({ id: newId, ...payload, poin_didapat: poin });
          if (n) n.total_poin += poin;
          showToast(`Setoran ${newId} dicatat (mode demo): +${fmt(poin)} poin`);
        }
        await loadAllData();
        renderAll();
        document.getElementById("setoran-berat").value = "1.0";
        updateSetoranPreview();
        switchView("riwayat", closeDrawer);
      } catch (err) {
        showToast(err.message, "error");
      }
    });

    document.getElementById("form-tukar")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const payload = {
        nasabah_id: document.getElementById("tukar-nasabah").value,
        tujuan: document.getElementById("tukar-tujuan").value,
        jumlah_poin: Math.round(Number(document.getElementById("tukar-jumlah").value)),
      };
      try {
        if (onlineMode) {
          const res = await apiRequest("/api/tukar-poin", { method: "POST", body: JSON.stringify(payload) });
          showToast(res.message);
        } else {
          const n = state.nasabah.find((x) => x.id === payload.nasabah_id);
          if (!n || n.total_poin < payload.jumlah_poin) {
            throw new Error(`Saldo poin tidak mencukupi. Saldo ${n ? n.nama : ""}: ${fmt(n?.total_poin || 0)} poin.`);
          }
          n.total_poin -= payload.jumlah_poin;
          const txId = nextId(state.penukaran, "TKR-", 3);
          state.penukaran.unshift({
            id: txId,
            nasabah_id: n.id,
            nasabah_nama: n.nama,
            tujuan: payload.tujuan,
            jumlah_poin: payload.jumlah_poin,
            sisa_poin: n.total_poin,
            tanggal: new Date().toISOString().slice(0, 10),
          });
          showToast(`Penukaran ${txId} berhasil (mode demo): −${fmt(payload.jumlah_poin)} poin`);
        }
        await loadAllData();
        renderAll();
      } catch (err) {
        showToast(err.message, "error");
      }
    });
  }

  // ---------- INIT AUTH PAGE ----------
  async function initAuthPage() {
    await checkBackend();
    if (window.location.hash === "#sesi-berakhir") {
      history.replaceState(null, "", window.location.pathname);
      showToast("Sesi berakhir, silakan masuk lagi.", "error");
    }
    // Dashboard butuh login bila backend aktif, jadi tautannya disembunyikan.
    document.getElementById("auth-back-link")?.toggleAttribute("hidden", onlineMode && !getSavedUser()?.token);

    // Update live stats on left eco panel if backend is online
    if (onlineMode) {
      try {
        const res = await apiRequest("/api/summary");
        const kgEl = document.getElementById("auth-stat-kg");
        const poinEl = document.getElementById("auth-stat-poin");
        if (kgEl) kgEl.textContent = fmtKg(res.data.total_sampah_kg);
        if (poinEl) poinEl.textContent = fmt(res.data.total_saldo_beredar);
      } catch {}
    }

    const tabLogin = document.getElementById("tab-login");
    const tabReg = document.getElementById("tab-register");
    const formLogin = document.getElementById("form-login");
    const formReg = document.getElementById("form-register");
    const heading = document.getElementById("auth-heading");
    const sub = document.getElementById("auth-sub");

    const activeTabCls =
      "px-gutter-md py-2 rounded-sm bg-light-on-surface text-light-surface font-label text-label-sm shadow-sm transition-colors duration-state-change";
    const idleTabCls =
      "px-gutter-md py-2 rounded-sm text-light-on-surface-variant font-label text-label-sm hover:text-light-on-surface transition-colors duration-state-change";

    function switchAuth(mode) {
      const isReg = mode === "register";
      formLogin.hidden = isReg;
      formReg.hidden = !isReg;
      tabReg.className = isReg ? activeTabCls : idleTabCls;
      tabLogin.className = isReg ? idleTabCls : activeTabCls;
      tabReg.setAttribute("aria-selected", String(isReg));
      tabLogin.setAttribute("aria-selected", String(!isReg));
      heading.textContent = isReg ? "Daftar Nasabah Baru" : "Masuk ke EcoBank";
      sub.textContent = isReg
        ? "Buat akun untuk mulai menabung sampah dan mengumpulkan poin."
        : "Masuk sebagai admin atau nasabah untuk mengelola bank sampah.";
    }

    tabLogin?.addEventListener("click", () => switchAuth("login"));
    tabReg?.addEventListener("click", () => switchAuth("register"));
    document.getElementById("btn-forgot")?.addEventListener("click", () => {
      showToast("Fitur reset kata sandi hanya tersedia di produksi. Gunakan akun uji lokal untuk mencoba.", "error");
    });

    function saveSession(user) {
      clearSession();
      const remember = document.getElementById("remember-me")?.checked;
      const store = remember ? localStorage : sessionStorage;
      store.setItem("ecobank_user", JSON.stringify(user));
    }

    formLogin?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const no_hp = document.getElementById("login-hp").value.trim();
      const password = document.getElementById("login-pw").value;
      try {
        if (onlineMode) {
          const res = await apiRequest("/api/auth/login", { method: "POST", body: JSON.stringify({ no_hp, password }) });
          saveSession({ ...res.user, token: res.token });
          showToast("Login berhasil, mengalihkan ke Dashboard...");
        } else {
          const isAdmin = no_hp === "08000000000";
          saveSession({ nama: isAdmin ? "Admin EcoBank" : "Nasabah Demo", role: isAdmin ? "admin" : "nasabah" });
          showToast("Mode demo aktif, masuk ke Dashboard...");
        }
        setTimeout(() => (window.location.href = "index.html"), 650);
      } catch (err) {
        showToast(err.message, "error");
      }
    });

    formReg?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const nama = document.getElementById("reg-nama").value.trim();
      const no_hp = document.getElementById("reg-hp").value.trim();
      const alamat = document.getElementById("reg-alamat")?.value.trim() || "-";
      const password = document.getElementById("reg-pw").value;
      try {
        if (onlineMode) {
          const res = await apiRequest("/api/auth/register", {
            method: "POST",
            body: JSON.stringify({ nama, no_hp, alamat, password }),
          });
          saveSession({ ...res.user, token: res.token });
          showToast("Akun berhasil terdaftar, mengalihkan...");
        } else {
          saveSession({ nama, role: "nasabah" });
          showToast("Registrasi simulasi (mode demo), mengalihkan...");
        }
        setTimeout(() => (window.location.href = "index.html"), 650);
      } catch (err) {
        showToast(err.message, "error");
      }
    });
  }

  // ---------- INIT TEAM PAGE ----------
  async function initTeamPage() {
    initSidebarChrome();
    await checkBackend();
    let members = demoState.team;
    if (onlineMode) {
      try {
        const res = await apiRequest("/api/team");
        members = res.data;
      } catch {}
    }
    const grid = document.getElementById("team-grid");
    if (!grid) return;
    grid.innerHTML = "";
    members.forEach((m) => {
      const initials = String(m.nama || "")
        .split(" ")
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() || "")
        .join("");
      grid.appendChild(
        el(
          "article",
          { class: "h-full bg-light-surface-container-lowest rounded-lg p-gutter-xl flex flex-col items-center text-center gap-gutter-md" },
          el(
            "div",
            { class: "w-16 h-16 rounded-full bg-eco-tint text-light-primary border border-light-outline-variant flex items-center justify-center font-headline text-headline-md", text: initials }
          ),
          el(
            "div",
            { class: "flex flex-col gap-gutter-xs" },
            el("h2", { class: "font-headline text-title-md text-light-on-surface", text: m.nama }),
            el("p", { class: "font-mono text-mono-sm text-light-primary tabular-nums", text: m.nim })
          )
        )
      );
    });
  }

  if (document.getElementById("view-dashboard")) initDashboard();
  else if (document.getElementById("form-login")) initAuthPage();
  else if (document.getElementById("team-grid")) initTeamPage();
})();
