import { Router } from "express";
import { z } from "zod";
import { env } from "../config/env.js";
import { query, withTransaction, retryOnConflict } from "../db/pool.js";
import { now } from "../lib/clock.js";
import { httpError } from "../lib/httpError.js";
import {
  parseBody,
  int,
  optInt,
  optOneOf,
  text,
  num,
  optNum,
} from "../lib/validate.js";
import { publish } from "../lib/cartHub.js";
import {
  wibParts,
  closingInfo,
  nextSeqId,
  plusMinute,
  summarize,
  reconcile,
} from "../lib/staffRules.js";
import {
  SHIFT_COLS,
  findActiveShift,
  closeStaleShifts,
  shiftTransactions,
} from "../lib/shiftQueries.js";

// Siklus shift harian staf (semua butuh token role staff; pemasangan di routes/index.js).
//   GET  /api/v1/shifts/current   status shift + jam closing + info gerobak
//   POST /api/v1/shifts/start     "Mulai Jualan"  { location_id, cup_dibawa, weather? }
//   POST /api/v1/shifts/end       "Selesai Shift" { cup_sisa, setoran_tunai_fisik?, mutasi_qris_aktual? }
const router = Router();

const startSchema = z.object({
  location_id: text("Lokasi berjualan", 10),
  botol_dibawa: optInt("Jumlah botol dibawa", 0, 500),
  mode_operasi: optOneOf("Mode operasi", ["tetap", "mangkal", "keliling"]),
  cup_dibawa: int("Jumlah cup dibawa", 1, 500),
  weather: optOneOf("Cuaca", ["Cerah", "Berawan", "Hujan"]),
});

const endSchema = z.object({
  botol_sisa: optInt("Sisa botol", 0, 500),
  cup_sisa: int("Sisa cup", 0, 500),
  setoran_tunai_fisik: optInt("Setoran tunai", 0, 1_000_000_000),
  mutasi_qris_aktual: optInt("Mutasi QRIS", 0, 1_000_000_000),
});

// ---- lokasi live ----
// Kotak kasar wilayah Indonesia: menolak koordinat sampah (0,0), salah tanda, dll.
const locSchema = z.object({
  latitude: num("Latitude", -11.5, 6.5),
  longitude: num("Longitude", 94.5, 141.5),
  accuracy: optNum("Akurasi", 0, 1_000_000),
});
export const MAX_ACCURACY_M = 300; // GPS ponsel biasanya 5–30 m; di atas ini biasanya tebakan jaringan/IP
const MIN_GAP_MS = 2000; // batas kiriman per gerobak agar DB & peta tidak dibanjiri
const lastAccepted = new Map();
const round6 = (n) => Math.round(n * 1e6) / 1e6;

async function getCart(q, cartId) {
  const { rows } = await q(
    `SELECT cart_id, cart_name, default_mode, cup_capacity FROM carts WHERE cart_id = $1`,
    [cartId],
  );
  return rows[0] ?? null;
}

router.get("/current", async (req, res, next) => {
  try {
    const t = now();
    const w = wibParts(t);
    const closedN = await closeStaleShifts(
      query,
      req.staff.cart_id,
      w.date,
      env.staffClosingTime,
    );
    if (closedN) publish();
    const [shift, cart] = await Promise.all([
      findActiveShift(query, req.staff.cart_id),
      getCart(query, req.staff.cart_id),
    ]);
    res.json({
      server_time: t.toISOString(),
      wib: { date: w.date, time: w.time.slice(0, 5) },
      closing: closingInfo(w, env.staffClosingTime),
      cart,
      shift,
    });
  } catch (e) {
    next(e);
  }
});

router.post("/start", async (req, res, next) => {
  try {
    const body = parseBody(startSchema, req.body);
    const out = await retryOnConflict(() =>
      withTransaction(async (q) => {
        const w = wibParts(now());
        const closing = closingInfo(w, env.staffClosingTime);
        if (closing.is_closed) {
          throw httpError(
            409,
            "DAY_CLOSED",
            `Sudah lewat jam closing (${closing.closing_time}). Shift baru tidak bisa dimulai.`,
          );
        }
        const cartId = req.staff.cart_id;
        await closeStaleShifts(q, cartId, w.date, env.staffClosingTime);
        if (await findActiveShift(q, cartId)) {
          throw httpError(
            409,
            "SHIFT_ALREADY_ACTIVE",
            "Shift Anda masih berjalan. Selesaikan dulu sebelum memulai yang baru.",
          );
        }
        const loc = await q(
          `SELECT location_id FROM locations WHERE location_id = $1`,
          [body.location_id],
        );
        if (!loc.rows[0]) {
          throw httpError(
            400,
            "VALIDATION_ERROR",
            "Lokasi yang dipilih tidak ditemukan",
          );
        }
        const cart = await getCart(q, cartId);
        if (!cart)
          throw httpError(400, "VALIDATION_ERROR", "Gerobak tidak ditemukan");

        const prefix = `SHF-${w.date.replaceAll("-", "")}-`;
        const last = await q(
          `SELECT shift_id FROM shifts WHERE shift_id LIKE $1 ORDER BY shift_id DESC LIMIT 1`,
          [`${prefix}%`],
        );
        const shiftId = nextSeqId(prefix, last.rows[0]?.shift_id, 4);

        await q(
          `INSERT INTO shifts (shift_id, shift_date, cart_id, staff_user_id, location_id,
                               mode_operasi, start_time, weather, cup_dibawa, botol_dibawa, status)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'aktif')`,
          [
            shiftId,
            w.date,
            cartId,
            req.staff.user_id,
            body.location_id,
            body.mode_operasi ?? cart.default_mode,
            w.ts,
            body.weather,
            body.cup_dibawa,
            body.botol_dibawa ?? 0,
          ],
        );
        await q(
          `UPDATE carts SET is_active = TRUE, current_location_id = $2,
                  current_latitude = NULL, current_longitude = NULL, last_updated_at = NOW()
            WHERE cart_id = $1`,
          [cartId, body.location_id],
        );
        const { rows } = await q(
          `SELECT ${SHIFT_COLS} FROM shifts WHERE shift_id = $1`,
          [shiftId],
        );
        return { shift: rows[0], closing };
      }),
    );
    publish();
    res.status(201).json(out);
  } catch (e) {
    next(e);
  }
});

router.post("/end", async (req, res, next) => {
  try {
    const body = parseBody(endSchema, req.body);
    const out = await withTransaction(async (q) => {
      const w = wibParts(now());
      const cartId = req.staff.cart_id;
      await closeStaleShifts(q, cartId, w.date, env.staffClosingTime);
      const active = await findActiveShift(q, cartId);
      if (!active) {
        throw httpError(
          409,
          "NO_ACTIVE_SHIFT",
          "Tidak ada shift aktif untuk diselesaikan.",
        );
      }
      if (body.botol_sisa > active.botol_dibawa || (active.botol_dibawa > 0 && body.botol_sisa == null)) {
        throw httpError(400, "VALIDATION_ERROR", `Isi sisa botol antara 0 dan ${active.botol_dibawa}.`);
      }
      if (body.cup_sisa > active.cup_dibawa) {
        throw httpError(
          400,
          "VALIDATION_ERROR",
          `Sisa cup tidak boleh lebih dari cup yang dibawa (${active.cup_dibawa})`,
        );
      }
      let endTs = w.ts;
      if (endTs <= active.start_time.slice(0, 19)) {
        endTs = plusMinute(active.start_time.slice(0, 19));
      }
      await q(
        `UPDATE shifts SET status = 'selesai', end_time = $2, cup_sisa = $3,
                setoran_tunai_fisik = $4, mutasi_qris_aktual = $5, botol_sisa = $6
          WHERE shift_id = $1`,
        [
          active.shift_id,
          endTs,
          body.cup_sisa,
          body.setoran_tunai_fisik,
          body.mutasi_qris_aktual,
          body.botol_sisa ?? 0,
        ],
      );
      await q(
        `UPDATE carts SET is_active = FALSE, current_latitude = NULL, current_longitude = NULL,
                last_updated_at = NOW() WHERE cart_id = $1`,
        [cartId],
      );
      const { rows } = await q(
        `SELECT ${SHIFT_COLS} FROM shifts WHERE shift_id = $1`,
        [active.shift_id],
      );
      const txRows = await shiftTransactions(q, active.shift_id);
      return {
        shift: rows[0],
        summary: summarize(txRows),
        reconciliation: reconcile(rows[0], txRows),
        locked: true,
      };
    });
    publish();
    res.json(out);
  } catch (e) {
    next(e);
  }
});

// Pindah titik jual terdaftar, terpisah dari pengiriman koordinat GPS.
const moveSchema = z.object({
  shift_id: text("Shift", 20),
  location_id: text("Lokasi berjualan", 10),
});

router.patch("/location", async (req, res, next) => {
  try {
    const { shift_id, location_id } = parseBody(moveSchema, req.body);
    const cartId = req.staff.cart_id;
    await withTransaction(async (q) => {
      const { rows } = await q(
        `SELECT mode_operasi FROM shifts
          WHERE shift_id = $1 AND cart_id = $2 AND staff_user_id = $3
            AND status = 'aktif' AND shift_date = $4 FOR UPDATE`,
        [shift_id, cartId, req.staff.user_id, wibParts(now()).date],
      );
      if (!rows.length || closingInfo(wibParts(now()), env.staffClosingTime).is_closed) {
        throw httpError(409, "SHIFT_LOCKED", "Shift tidak aktif atau sudah lewat jam closing.");
      }
      if (rows[0].mode_operasi !== "keliling") {
        throw httpError(409, "LOCATION_LOCKED", "Hanya shift keliling yang dapat pindah lokasi.");
      }
      const location = await q("SELECT location_id FROM locations WHERE location_id = $1", [location_id]);
      if (!location.rowCount) throw httpError(400, "VALIDATION_ERROR", "Lokasi berjualan tidak ditemukan.");
      await q("UPDATE shifts SET location_id = $2 WHERE shift_id = $1", [shift_id, location_id]);
      await q(
        `UPDATE carts SET current_location_id = $2, current_latitude = NULL,
                current_longitude = NULL, last_updated_at = NOW() WHERE cart_id = $1`,
        [cartId, location_id],
      );
    });
    publish();
    res.json({ shift_id, location_id });
  } catch (e) {
    next(e);
  }
});

// POST /shifts/location { latitude, longitude, accuracy? }
// Posisi GPS perangkat staf -> carts.current_* -> langsung disiarkan ke peta customer.
// Hanya bila shift aktif, izin admin (is_authorized) menyala, dan belum lewat jam closing.
router.post("/location", async (req, res, next) => {
  try {
    const b = parseBody(locSchema, req.body);
    if (b.accuracy !== null && b.accuracy > MAX_ACCURACY_M) {
      throw httpError(
        422,
        "LOW_ACCURACY",
        `Sinyal GPS kurang akurat (±${Math.round(b.accuracy)} m). Pindah ke tempat terbuka lalu coba lagi.`,
      );
    }
    const t = now();
    const cartId = req.staff.cart_id;
    const prev = lastAccepted.get(cartId);
    if (prev !== undefined && t.getTime() - prev < MIN_GAP_MS) {
      return res.json({ accepted: false, reason: "TOO_FAST" });
    }
    const closing = closingInfo(wibParts(t), env.staffClosingTime);
    if (closing.is_closed) {
      throw httpError(
        409,
        "DAY_CLOSED",
        `Sudah lewat jam closing (${closing.closing_time}). Lokasi tidak lagi dibagikan.`,
      );
    }
    const { rows } = await query(
      `SELECT is_authorized, is_active FROM carts WHERE cart_id = $1`,
      [cartId],
    );
    const c = rows[0];
    if (!c) throw httpError(404, "NOT_FOUND", "Gerobak tidak ditemukan");
    if (!c.is_authorized) {
      throw httpError(
        403,
        "GPS_NOT_ALLOWED",
        "Pelacakan lokasi gerobak dinonaktifkan oleh admin.",
      );
    }
    if (!c.is_active) {
      throw httpError(
        409,
        "NO_ACTIVE_SHIFT",
        "Mulai shift dulu untuk membagikan lokasi.",
      );
    }
    const upd = await query(
      `UPDATE carts SET current_latitude = $2, current_longitude = $3, last_updated_at = NOW()
        WHERE cart_id = $1 AND is_active = TRUE AND is_authorized = TRUE`,
      [cartId, round6(b.latitude), round6(b.longitude)],
    );
    if (!upd.rowCount) {
      throw httpError(
        409,
        "NO_ACTIVE_SHIFT",
        "Mulai shift dulu untuk membagikan lokasi.",
      );
    }
    lastAccepted.set(cartId, t.getTime());
    publish();
    res.json({ accepted: true, updated_at: t.toISOString() });
  } catch (e) {
    next(e);
  }
});

export default router;
