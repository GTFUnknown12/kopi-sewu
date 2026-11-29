import { api } from "./api.js";

/* ------------------------------------------------------------------------------------------
 * DATA & KONTRAK UNTUK PORTAL STAF
 * Utk mas adlan
 * Selama endpoint belum ada (404/501) layar memakai data contoh di bawah (sama dengan seed DB:
 * 14 menu & 6 lokasi) dan menampilkan lencana "Data contoh". Begitu endpoint dibuat, layar
 * otomatis memakai data asli (lihat useResource di adminData.js).
 *
 * GET  /api/v1/menu
 *   -> { menu: [{ menu_id, menu_name, category: 'Kopi'|'Non Kopi'|'Botolan', unit_type: 'cup'|'botol',
 *        price, image_url|null, is_available }] }            (tabel menu)
 * GET  /api/v1/locations
 *   -> { locations: [{ location_id, location_name, area }] }  (tabel locations)
 * POST /api/v1/transactions
 *   body { mode: 'satuan'|'batch', location_id, payment_method: 'Tunai'|'QRIS',
 *          items: [{ menu_id, qty }] }
 *   -> { transaction_id, total_qty, total_price }
 *   Harga, kategori, unit_type, total, HPP WAJIB dihitung backend (jangan percaya angka dari frontend).
 *   qty tiap item 1–100; qty >= 15 otomatis 'bulk_order'. payment_method wajib (tidak boleh kosong).
 * ---------------------------------------------------------------------------------------- */

const driveThumb = (id) =>
  `https://drive.google.com/thumbnail?id=${id}&sz=w480`;

export const MENU_PLACEHOLDER = {
  menu: [
    {
      menu_id: "MNU-01",
      menu_name: "Butterscotch",
      category: "Kopi",
      unit_type: "cup",
      price: 18000,
      image_url: driveThumb("1Qk8ANUc1KEQpKWmaXTIyD57Xn5qutoLG"),
      is_available: true,
    },
    {
      menu_id: "MNU-02",
      menu_name: "Kopi Susu",
      category: "Kopi",
      unit_type: "cup",
      price: 15000,
      image_url: driveThumb("1vFED9hUBr_SJOSLa5rRdHzT5Ey785H5l"),
      is_available: true,
    },
    {
      menu_id: "MNU-03",
      menu_name: "Americano",
      category: "Kopi",
      unit_type: "cup",
      price: 15000,
      image_url: driveThumb("1nI84_NxWEbcGHOzmDzW17WDKTN56khdw"),
      is_available: true,
    },
    {
      menu_id: "MNU-04",
      menu_name: "Sunkisst Americano",
      category: "Kopi",
      unit_type: "cup",
      price: 18000,
      image_url: driveThumb("1dTfRQQ6c6C5oXHNbI-OgbvYLXR62h2e6"),
      is_available: true,
    },
    {
      menu_id: "MNU-05",
      menu_name: "Lemon Coffee",
      category: "Kopi",
      unit_type: "cup",
      price: 18000,
      image_url: driveThumb("1cnFUUmv2iiwkGO55Ek-x12QjJS8xQL_o"),
      is_available: true,
    },
    {
      menu_id: "MNU-06",
      menu_name: "Caramel Macchiato",
      category: "Kopi",
      unit_type: "cup",
      price: 18000,
      image_url: driveThumb("10Tp9HCD80FmJuBdsJaK97MEt6leYXrEj"),
      is_available: true,
    },
    {
      menu_id: "MNU-07",
      menu_name: "Kopi Aren",
      category: "Kopi",
      unit_type: "cup",
      price: 18000,
      image_url: driveThumb("1QqJVMsbQe6IoCfFP-iBm8djNIeGfe9aU"),
      is_available: true,
    },
    {
      menu_id: "MNU-08",
      menu_name: "Kopi Sewu Signature",
      category: "Kopi",
      unit_type: "cup",
      price: 18000,
      image_url: driveThumb("1uJmUZzlsfDoo63rV9vErfAD1ngNxhCkw"),
      is_available: true,
    },
    {
      menu_id: "MNU-09",
      menu_name: "Strawberry Matcha Latte",
      category: "Non Kopi",
      unit_type: "cup",
      price: 20000,
      image_url: driveThumb("1jNqx7cgelMOpS_wwhU-UdlZwTEtVFpy5"),
      is_available: true,
    },
    {
      menu_id: "MNU-10",
      menu_name: "Classic Dark Choco",
      category: "Non Kopi",
      unit_type: "cup",
      price: 16000,
      image_url: driveThumb("1VJBoWFSYbK6zqgtNnx9mfFjHORK36SwZ"),
      is_available: true,
    },
    {
      menu_id: "MNU-11",
      menu_name: "Chocoberry",
      category: "Non Kopi",
      unit_type: "cup",
      price: 20000,
      image_url: driveThumb("1_r5AjF68OSNAUHQDYaoDgnk05CRUl9-Y"),
      is_available: true,
    },
    {
      menu_id: "MNU-12",
      menu_name: "Matcha Latte",
      category: "Non Kopi",
      unit_type: "cup",
      price: 16000,
      image_url: driveThumb("1VxvOdW-xEo1fqoShmjMEn7YUMt7KoQsy"),
      is_available: true,
    },
    {
      menu_id: "MNU-13",
      menu_name: "Botolan 1 Liter",
      category: "Botolan",
      unit_type: "botol",
      price: 75000,
      image_url: null,
      is_available: true,
    },
    {
      menu_id: "MNU-14",
      menu_name: "Botolan 250 ml",
      category: "Botolan",
      unit_type: "botol",
      price: 25000,
      image_url: null,
      is_available: true,
    },
  ],
};

export const LOCATIONS_PLACEHOLDER = {
  locations: [
    {
      location_id: "LOC-01",
      location_name: "Outlet Kopi Sewu (Vitka Futsal Tiban)",
      area: "Tiban, Sekupang",
    },
    {
      location_id: "LOC-02",
      location_name: "Tiban Centre (Jl. Gajah Mada)",
      area: "Tiban, Sekupang",
    },
    {
      location_id: "LOC-03",
      location_name: "STC Sekupang (Sungai Harapan)",
      area: "Sekupang",
    },
    {
      location_id: "LOC-04",
      location_name: "Kawasan Kampus UIB (Baloi - Sei Ladi)",
      area: "Baloi",
    },
    {
      location_id: "LOC-05",
      location_name: "Alun-Alun Engku Putri Batam Centre",
      area: "Batam Centre",
    },
    {
      location_id: "LOC-06",
      location_name: "Kawasan Politeknik Negeri Batam (Polibatam)",
      area: "Batam Centre",
    },
  ],
};

export const CATEGORIES = ["Semua", "Kopi", "Non Kopi", "Botolan"];

/** Terima bentuk { menu: [...] } maupun array langsung. */
export const toList = (data, key) =>
  Array.isArray(data) ? data : Array.isArray(data?.[key]) ? data[key] : [];

/** Kirim transaksi. 404/501 (endpoint belum ada) -> disimpan di layar saja & ditandai `demo`. */
export async function submitTransaction(payload) {
  try {
    const res = await api("/transactions", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return { ...res, demo: false };
  } catch (e) {
    if (e.status === 404 || e.status === 501) return { demo: true };
    throw e;
  }
}

const pad = (n, l = 2) => String(n).padStart(l, "0");

/** "#KS-201126-048" (ddmmyy + nomor urut). Hanya untuk tampilan saat backend belum memberi ID. */
export function localTxId(seq, d = new Date()) {
  return `#KS-${pad(d.getDate())}${pad(d.getMonth() + 1)}${String(d.getFullYear()).slice(2)}-${pad(seq, 3)}`;
}

const WIB = { timeZone: "Asia/Jakarta" };
export const jamWib = (d = new Date()) =>
  `${new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    ...WIB,
  })
    .format(d)
    .replace(".", ":")} WIB`;
export const tanggalPanjang = (d = new Date()) =>
  new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    ...WIB,
  }).format(d);
