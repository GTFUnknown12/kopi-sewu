/* ------------------------------------------------------------------------------------------
 * DAFTAR ENDPOINT TERPUSAT satu-satunya tempat path API ditulis.
 *
 * Untuk tim Backend/AI: cari entri bertanda `placeholder: true`. Selama endpoint itu belum ada
 * (404/501), layar memakai data contoh dan menampilkan lencana "Data contoh". Setelah endpoint
 * jadi, TIDAK perlu mengubah komponen: layar otomatis memakai data asli.
 * Pantau statusnya langsung di halaman /admin/integrasi (hanya saat `npm run dev`).
 * Penjelasan lengkap bentuk request/response: docs/KONTRAK_FRONTEND_PLACEHOLDER.md
 * ---------------------------------------------------------------------------------------- */

export const EP = {
  // Analitik (DS): sudah ada, saat ini membaca JSON mock di backend/src/mock.
  summary: "/dashboard/summary",
  dashLocations: "/dashboard/locations-and-carts",
  peakHours: "/dashboard/peak-hours",
  topMenus: "/dashboard/top-menus",
  reconciliation: "/dashboard/reconciliation",
  // Operasional admin: BELUM ada -> placeholder di lib/adminData.js
  fleet: "/admin/fleet",
  recentTx: (limit = 4) => `/admin/transactions/recent?limit=${limit}`,
  staffAccounts: "/admin/staff",
  staffAccount: (userId) => `/admin/staff/${userId}`,
  staffGps: (staffId) => `/admin/staff/${staffId}/gps`,
  // Portal staf: BELUM ada -> placeholder di lib/staffData.js
  menu: "/menu",
  locationList: "/locations",
  transactions: "/transactions",
  // Asisten AI (Express -> FastAPI Tim AE): BELUM ada -> jawaban contoh di lib/aiChat.js
  aiChat: "/ai/chat",
};

/** Dipakai halaman /admin/integrasi. `test: "get"` dicek otomatis, `"ai"` lewat tombol, `null` tidak dites. */
export const REGISTRY = [
  {
    id: "summary",
    method: "GET",
    path: EP.summary,
    owner: "Backend",
    ui: "Dasbor & Laporan: KPI, tren",
    source: "agregasi transactions + shifts",
    placeholder: false,
    test: "get",
  },
  {
    id: "dashLocations",
    method: "GET",
    path: EP.dashLocations,
    owner: "Backend",
    ui: "Dasbor: omzet per gerobak, peta",
    source: "locations, carts, transactions",
    placeholder: false,
    test: "get",
  },
  {
    id: "peakHours",
    method: "GET",
    path: EP.peakHours,
    owner: "Backend",
    ui: "Dasbor: ritme penjualan",
    source: "transactions per jam",
    placeholder: false,
    test: "get",
  },
  {
    id: "topMenus",
    method: "GET",
    path: EP.topMenus,
    owner: "Backend",
    ui: "Laporan: top 5 menu",
    source: "transactions + menu",
    placeholder: false,
    test: "get",
  },
  {
    id: "reconciliation",
    method: "GET",
    path: EP.reconciliation,
    owner: "Backend",
    ui: "Laporan: rekonsiliasi shift",
    source: "shifts + transactions",
    placeholder: false,
    test: "get",
  },
  {
    id: "fleet",
    method: "GET",
    path: EP.fleet,
    owner: "Backend",
    ui: "Dasbor, Gerobak & Staf",
    source: "carts, users(role=staff), shifts, transactions hari ini",
    placeholder: true,
    test: "get",
  },
  {
    id: "recentTx",
    method: "GET",
    path: EP.recentTx(4),
    owner: "Backend",
    ui: "Dasbor: transaksi terbaru",
    source: "transactions hari ini",
    placeholder: true,
    test: "get",
  },
  {
    id: "staffAccounts",
    method: "GET",
    path: EP.staffAccounts,
    owner: "Backend",
    ui: "Admin: daftar akun staf (POST tambah, DELETE hapus)",
    source: "users(role=staff) + carts",
    placeholder: true,
    test: "get",
  },
  {
    id: "staffGps",
    method: "PATCH",
    path: EP.staffGps(":staff_id"),
    owner: "Backend",
    ui: "Toggle izin GPS staf",
    source: "users / carts",
    placeholder: true,
    test: null,
  },
  {
    id: "menu",
    method: "GET",
    path: EP.menu,
    owner: "Backend",
    ui: "Portal staf: daftar menu",
    source: "tabel menu",
    placeholder: true,
    test: "get",
  },
  {
    id: "locationList",
    method: "GET",
    path: EP.locationList,
    owner: "Backend",
    ui: "Portal staf: pilih lokasi",
    source: "tabel locations",
    placeholder: true,
    test: "get",
  },
  {
    id: "transactions",
    method: "POST",
    path: EP.transactions,
    owner: "Backend",
    ui: "Portal staf: simpan transaksi",
    source: "INSERT transactions",
    placeholder: true,
    test: null,
  },
  {
    id: "aiChat",
    method: "POST",
    path: EP.aiChat,
    owner: "AI (Tim AE)",
    ui: "Dasbor: Asisten AI",
    source: "Express -> FastAPI /chat",
    placeholder: true,
    test: "ai",
  },
];
