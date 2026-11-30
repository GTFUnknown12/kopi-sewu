import { useEffect, useState } from "react";
import { api } from "./api.js";

/**
 * Ambil data dari backend. Selama endpoint BELUM dibuat (404/501), pakai `placeholder` dan set
 * isPlaceholder=true supaya UI menampilkan lencana "Data contoh". Begitu tim backend membuat
 * endpoint-nya (data dari DB), halaman otomatis memakai data asli tanpa mengubah komponen.
 * Error lain (jaringan, 500, 401) tetap ditampilkan sebagai error, tidak disamarkan dengan data contoh.
 */
export function useResource(path, placeholder) {
  const [s, setS] = useState({
    data: null,
    error: "",
    loading: true,
    isPlaceholder: false,
  });
  useEffect(() => {
    let alive = true;
    api(path)
      .then(
        (data) =>
          alive &&
          setS({ data, error: "", loading: false, isPlaceholder: false }),
      )
      .catch((e) => {
        if (!alive) return;
        if (e.status === 404 || e.status === 501)
          setS({
            data: placeholder,
            error: "",
            loading: false,
            isPlaceholder: true,
          });
        else
          setS({
            data: null,
            error: e.message,
            loading: false,
            isPlaceholder: false,
          });
      });
    return () => {
      alive = false;
    };
  }, [path, placeholder]);
  return s;
}

/* ------------------------------------------------------------------------------------------
 * KONTRAK ENDPOINT UNTUK BACKEND (ganti isi placeholder di bawah dengan query DB)
 *
 * GET /api/v1/admin/fleet
 *   -> { carts: [{ cart_id, cart_name, staff_id, staff_alias, status: 'aktif'|'offline'|'maintenance',
 *        shift_label, location_name, area, gps_allowed, cup_capacity, cups_sold_today, revenue_today_idr }] }
 *   Sumber: carts (+ is_active, current_location_id), users (role='staff'), shifts & transactions hari ini.
 *
 * PATCH /api/v1/admin/staff/:staff_id/gps   body { allowed: boolean }
 *   Menyimpan izin lokasi staf (dipakai tombol toggle).
 *
 * GET /api/v1/admin/transactions/recent?limit=4
 *   -> { total_today, rows: [{ time, cart_id, staff_alias, items, payment_method: 'Tunai'|'QRIS', total_idr, status }] }
 *   Sumber: transactions hari ini (urut terbaru).
 *
 * Nama staf memakai alias anonim (kamus data), bukan nama asli. Jangan kirim nomor HP.
 * ---------------------------------------------------------------------------------------- */
export const FLEET_PLACEHOLDER = {
  carts: [
    {
      cart_id: "CRT-00",
      cart_name: "Outlet Kopi Sewu Tiban",
      staff_id: "STF-001",
      staff_alias: "Staf Outlet",
      status: "aktif",
      shift_label: "08:00–22:00",
      location_name: "Vitka Futsal Tiban",
      area: "Tiban, Sekupang",
      gps_allowed: true,
      cup_capacity: 120,
      cups_sold_today: 68,
      revenue_today_idr: 1224000,
    },
    {
      cart_id: "CRT-01",
      cart_name: "Gerobak Sewu 01",
      staff_id: "STF-002",
      staff_alias: "Rider A",
      status: "aktif",
      shift_label: "07:00–15:00",
      location_name: "Tiban Centre",
      area: "Tiban, Sekupang",
      gps_allowed: true,
      cup_capacity: 80,
      cups_sold_today: 54,
      revenue_today_idr: 972000,
    },
    {
      cart_id: "CRT-02",
      cart_name: "Gerobak Sewu 02",
      staff_id: "STF-003",
      staff_alias: "Rider B",
      status: "aktif",
      shift_label: "10:00–18:00",
      location_name: "Kampus UIB",
      area: "Baloi",
      gps_allowed: true,
      cup_capacity: 75,
      cups_sold_today: 43,
      revenue_today_idr: 774000,
    },
    {
      cart_id: "CRT-03",
      cart_name: "Gerobak Sewu 03",
      staff_id: "STF-004",
      staff_alias: "Rider C",
      status: "aktif",
      shift_label: "07:00–15:00",
      location_name: "Alun-Alun Engku Putri",
      area: "Batam Centre",
      gps_allowed: true,
      cup_capacity: 85,
      cups_sold_today: 61,
      revenue_today_idr: 1098000,
    },
    {
      cart_id: "CRT-04",
      cart_name: "Gerobak Sewu 04",
      staff_id: "STF-005",
      staff_alias: "Rider D",
      status: "offline",
      shift_label: null,
      location_name: null,
      area: "Batam Centre",
      gps_allowed: false,
      cup_capacity: 75,
      cups_sold_today: 0,
      revenue_today_idr: 0,
    },
  ],
};

export const RECENT_TX_PLACEHOLDER = {
  total_today: 128,
  rows: [
    {
      time: "16:42",
      cart_id: "CRT-01",
      staff_alias: "Rider A",
      items: "3 cup · Kopi Aren, Americano",
      payment_method: "Tunai",
      total_idr: 54000,
      status: "tersimpan",
    },
    {
      time: "16:39",
      cart_id: "CRT-03",
      staff_alias: "Rider C",
      items: "2 cup · Kopi Susu",
      payment_method: "QRIS",
      total_idr: 36000,
      status: "tersimpan",
    },
    {
      time: "16:35",
      cart_id: "CRT-02",
      staff_alias: "Rider B",
      items: "2 cup · Matcha Latte",
      payment_method: "QRIS",
      total_idr: 44000,
      status: "tersimpan",
    },
    {
      time: "16:31",
      cart_id: "CRT-00",
      staff_alias: "Staf Outlet",
      items: "1 cup · Americano",
      payment_method: "Tunai",
      total_idr: 16000,
      status: "tersimpan",
    },
  ],
};

/* GET /api/v1/admin/staff -> { staff: [{ user_id: "STF-001", full_name, username, assigned_cart_id, cart_name, is_account_active, created_at }], carts: [{ cart_id, cart_name }] }
 * POST /api/v1/admin/staff  body { full_name, username, password, assigned_cart_id } -> 201 { staff }
 * DELETE /api/v1/admin/staff/:user_id -> { user_id, mode: 'deleted'|'deactivated', message }
 * Contoh di bawah hanya tampil selama endpoint belum ada. Tanpa nomor HP / kata sandi. */
export const STAFF_PLACEHOLDER = [
  {
    user_id: "STF-001",
    full_name: "Staf Contoh 1",
    username: "staf.contoh1",
    assigned_cart_id: "CRT-01",
    cart_name: "Gerobak Sewu 01",
    is_account_active: true,
  },
  {
    user_id: "STF-002",
    full_name: "Staf Contoh 2",
    username: "staf.contoh2",
    assigned_cart_id: "CRT-02",
    cart_name: "Gerobak Sewu 02",
    is_account_active: true,
  },
];
