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
  // Analitik (SQL langsung ke PostgreSQL). Tambahkan ?start_date&end_date&cart_id lewat useFilters().qs()
  range: "/dashboard/range",
  summary: "/dashboard/summary",
  dashLocations: "/dashboard/locations-and-carts",
  peakHours: "/dashboard/peak-hours",
  topMenus: "/dashboard/top-menus",
  reconciliation: "/dashboard/reconciliation",
  stockAdvice: "/dashboard/stock-advice",
  // Operasional admin (DB)
  fleet: "/admin/fleet",
  cartAuth: (cartId) => `/admin/carts/${cartId}/authorization`,
  recentTx: (limit = 8) => `/admin/transactions/recent?limit=${limit}`,
  transactions: "/admin/transactions",
  transactionsExport: "/admin/transactions/export",
  adminMenu: "/admin/menu",
  adminMenuItem: (id) => `/admin/menu/${id}`,
  staffAccounts: "/admin/staff",
  staffAccount: (userId) => `/admin/staff/${userId}`,
  // Portal staf (bukan bagian admin): menu sudah live; lokasi & simpan transaksi masih placeholder di lib/staffData.js
  menu: "/menu",
  locationList: "/locations",
  posTransactions: "/transactions",
  // Asisten AI (Express -> FastAPI Tim AE): belum ada -> jawaban contoh di lib/aiChat.js
  aiChat: "/ai/chat",
};

const live = (
  id,
  method,
  path,
  ui,
  source,
  test = "get",
  owner = "Backend",
) => ({ id, method, path, owner, ui, source, placeholder: false, test });

/** Dipakai halaman /admin/integrasi. `test: "get"` dicek otomatis, `"ai"` lewat tombol, `null` tidak dites. */
export const REGISTRY = [
  live(
    "range",
    "GET",
    EP.range,
    "Filter periode",
    "shifts (MIN/MAX tanggal), carts",
  ),
  live(
    "summary",
    "GET",
    EP.summary,
    "Ringkasan & Laporan: KPI, tren",
    "agregasi transactions + shifts",
  ),
  live(
    "dashLocations",
    "GET",
    EP.dashLocations,
    "Ringkasan & Laporan: lokasi, gerobak",
    "locations, carts, shifts, transactions",
  ),
  live(
    "peakHours",
    "GET",
    EP.peakHours,
    "Ringkasan & Laporan: jam ramai",
    "transactions per jam",
  ),
  live(
    "topMenus",
    "GET",
    EP.topMenus,
    "Ringkasan & Laporan: menu terlaris",
    "transactions + menu",
  ),
  live(
    "reconciliation",
    "GET",
    EP.reconciliation,
    "Laporan: rekonsiliasi shift",
    "shifts + transactions",
  ),
  live(
    "stockAdvice",
    "GET",
    EP.stockAdvice,
    "Laporan: saran stok cup",
    "shifts + transactions",
  ),
  live(
    "fleet",
    "GET",
    EP.fleet,
    "Ringkasan, Gerobak & Staf",
    "carts, users, shifts, transactions",
  ),
  live(
    "cartAuth",
    "PATCH",
    EP.cartAuth(":cart_id"),
    "Saklar izin gerobak",
    "carts.is_authorized",
    null,
  ),
  live(
    "recentTx",
    "GET",
    EP.recentTx(4),
    "Ringkasan: transaksi terbaru",
    "transactions",
  ),
  live(
    "transactions",
    "GET",
    `${EP.transactions}?limit=1`,
    "Transaksi: log + ekspor CSV",
    "transactions",
  ),
  live(
    "adminMenu",
    "GET",
    EP.adminMenu,
    "Menu: katalog + performa",
    "menu + transactions",
  ),
  live(
    "adminMenuItem",
    "PATCH",
    EP.adminMenuItem(":menu_id"),
    "Menu: ubah harga/HPP/ketersediaan",
    "menu",
    null,
  ),
  live(
    "staffAccounts",
    "GET",
    EP.staffAccounts,
    "Akun staf (POST/PATCH/DELETE)",
    "users + carts",
  ),
  live("menu", "GET", EP.menu, "Portal staf & pelanggan: katalog menu", "menu"),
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
    id: "posTransactions",
    method: "POST",
    path: EP.posTransactions,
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
    ui: "Ringkasan: Asisten AI",
    source: "Express -> FastAPI /chat",
    placeholder: false,
    test: "ai",
  },
];
