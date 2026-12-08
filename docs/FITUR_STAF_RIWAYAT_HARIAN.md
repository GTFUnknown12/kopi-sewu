# Fitur Staf: Shift Harian & Riwayat Transaksi yang Terkunci

## Aturan kunci (dicek di SERVER pada setiap request)

Transaksi boleh **diubah/dihapus** staf hanya bila **semua** syarat terpenuhi:

| #   | Syarat                                | Jika tidak terpenuhi                                 |
| --- | ------------------------------------- | ---------------------------------------------------- |
| 1   | Tanggal transaksi = hari ini (WIB)    | `PAST_DAY` — hari lampau hanya bisa dilihat          |
| 2   | Shift pemilik transaksi masih `aktif` | `SHIFT_ENDED` — "Selesai Shift" langsung mengunci    |
| 3   | Jam sekarang (WIB) < jam closing      | `AFTER_CLOSING` — terkunci walau shift belum ditutup |

- Jam closing: env `STAFF_CLOSING_TIME` (default `22:00`, WIB). Format salah → memakai 22:00.
- Setelah closing: transaksi baru & shift baru ditolak (`DAY_CLOSED`), tetapi **Selesai Shift tetap boleh** (staf masih perlu mengisi sisa cup & setoran).
- Shift yang lupa ditutup otomatis selesai pada jam closing hari itu saat staf membuka aplikasi berikutnya; `cup_sisa` dibiarkan `NULL` (→ rekonsiliasi `data_tidak_lengkap`, sesuai aturan DS, bukan `0`).
- Staf hanya bisa menyentuh transaksi **gerobak yang ditugaskan padanya** (dibaca dari DB, bukan dari isi token). Akun nonaktif langsung ditolak.
- Harga, kategori, unit, HPP, total selalu dihitung ulang server dari tabel `menu`. Mengubah qty pada menu yang sama **mempertahankan harga lama** transaksi itu.
- Setiap ubah/hapus tercatat di `transaction_audit_log` (aktor, sebelum, sesudah).

## Endpoint (semua `Authorization: Bearer <JWT>`)

| Method | Path                            | Role        | Keterangan                                                                                                                         |
| ------ | ------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/menu`, `/locations`           | staff/admin | HPP tidak dikirim                                                                                                                  |
| GET    | `/shifts/current`               | staff       | `{ server_time, wib, closing, cart, shift }`                                                                                       |
| POST   | `/shifts/start`                 | staff       | `{ location_id, cup_dibawa 1–500, weather? }` → 201                                                                                |
| POST   | `/shifts/end`                   | staff       | `{ cup_sisa, setoran_tunai_fisik?, mutasi_qris_aktual? }` → shift + rekonsiliasi                                                   |
| POST   | `/transactions`                 | staff       | `{ mode, location_id, payment_method, items[{menu_id, qty}] }` → 201 `{ transaction_id, transaction_ids, total_qty, total_price }` |
| GET    | `/transactions?date=YYYY-MM-DD` | staff       | default hari ini; tiap baris memuat `editable`, `lock_reason`, `lock_message`                                                      |
| PATCH  | `/transactions/:id`             | staff       | `{ menu_id?, qty?, payment_method? }`                                                                                              |
| DELETE | `/transactions/:id`             | staff       | —                                                                                                                                  |

Kode error utama: `VALIDATION_ERROR` 400 · `TX_LOCKED` 403 · `NOT_FOUND` 404 · `NO_ACTIVE_SHIFT`, `SHIFT_ALREADY_ACTIVE`, `DAY_CLOSED`, `LOCATION_MISMATCH`, `MENU_UNAVAILABLE` 409.

## Cara menjalankan

1. Jalankan `database/migrations/001_staff_transaction_lock.sql` sekali di Supabase/Neon (tabel audit + satu shift aktif per gerobak).
2. Tambahkan `STAFF_CLOSING_TIME=22:00` di `backend/.env` (opsional).
3. `npm --prefix backend test`.
4. Login sebagai staf → `/staf` → tab **Kasir** (mulai/selesai shift, input) dan **Riwayat Harian** (ubah/hapus, navigasi tanggal).

## Batasan yang disengaja

- Satu jam closing untuk semua gerobak (belum per gerobak).
- Tidak ada penjadwal: penutupan otomatis shift terjadi saat staf membuka aplikasi lagi. Peta publik (`/carts/active`, belum ada) sebaiknya juga memeriksa jam closing.
- Admin belum punya jalur koreksi transaksi terkunci.
- Satu baris transaksi = satu menu (model data DS); satu struk dengan 3 menu muncul sebagai 3 baris di riwayat.
- Pemeriksaan kunci dilakukan per request; request yang tepat bertabrakan dengan detik penutupan shift bisa lolos.

---

# Lokasi Live Gerobak (staf → peta customer)

```
HP staf --watchPosition--> POST /shifts/location --> carts.current_lat/lng
                                                        |  publish()
peta customer <------- SSE GET /carts/stream <---- cartHub (siaran < 0,5 dtk)
              <--(cadangan) polling GET /carts/active tiap 15 dtk
```

## Perilaku

- **Staf:** selama shift aktif, GPS dikirim otomatis saat bergeser ≥15 m, dan tiap ±20 detik walau diam (heartbeat). Layar dijaga menyala (Wake Lock). Tombol "Update GPS" mengirim posisi segar seketika.
- **Server menolak:** di luar wilayah Indonesia, akurasi > 300 m (`LOW_ACCURACY`), tanpa shift aktif, izin admin dimatikan (`GPS_NOT_ALLOWED`), lewat jam closing (`DAY_CLOSED`). Maks. 1 kiriman / 2 detik per gerobak.
- **Peta customer:** gerobak aktif memakai GPS; bila belum ada GPS memakai titik lokasi yang dipilih staf; gerobak tutup di titik asalnya. Tanda **Live** padam bila >2 menit tanpa update (posisi terakhir tetap tampil). Lewat jam closing semua otomatis tampil "tutup" tanpa scheduler.
- **Privasi:** koordinat staf **dihapus dari DB** saat shift selesai / ditutup otomatis / izin dimatikan. Publik hanya melihat alias (`carts.staff_alias`), bukan nama asli atau ID staf.
- **Admin:** `GET /admin/fleet` dan `PATCH /admin/carts/:id/authorization` (milik dasbor admin). Mencabut izin: gerobak hilang dari peta publik & koordinat staf dihapus. Menyalakan lagi: gerobak kembali tampil bila shift masih berjalan. Keduanya menyiarkan perubahan ke peta customer seketika.

## Batasan jujur

- **Web tidak bisa melacak di latar belakang.** Bila layar HP mati atau tab ditutup/di-background, browser menghentikan GPS. Staf harus membiarkan halaman terbuka & layar menyala. Pelacakan latar belakang sungguhan butuh aplikasi native.
- Geolocation hanya jalan di **HTTPS** (atau localhost).
- SSE butuh server yang bertahan hidup (Render/VPS/Railway). Di serverless murni (mis. Vercel Functions) koneksi akan terputus; frontend otomatis jatuh ke polling 15 detik. Beberapa instance server tetap sinkron lewat pengecekan DB tiap 15 detik.
- Batas 300 koneksi SSE bersamaan per instance.

## Migrasi

`database/migrations/001_staff_transaction_lock.sql` lalu `002_live_cart_location.sql` (keduanya idempotent).
