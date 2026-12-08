import { Router } from "express";
import { z } from "zod";
import { env } from "../config/env.js";
import { query, withTransaction, retryOnConflict } from "../db/pool.js";
import { now } from "../lib/clock.js";
import { httpError } from "../lib/httpError.js";
import { parseBody, oneOf, optOneOf, text } from "../lib/validate.js";
import {
  wibParts,
  closingInfo,
  lockState,
  nextSeqId,
  addDays,
  isRealDate,
  parseItems,
  planNewLines,
  planEdit,
  summarize,
} from "../lib/staffRules.js";
import {
  SHIFT_COLS,
  closeStaleShifts,
  findActiveShift,
} from "../lib/shiftQueries.js";

// Transaksi harian staf. Semua rute butuh token role staff dan HANYA menyentuh gerobak
// milik staf itu (assigned_cart_id dari DB).
//   POST   /api/v1/transactions        simpan transaksi (1 request = 1..n baris, 1 baris/menu)
//   GET    /api/v1/transactions?date=  riwayat satu hari (default hari ini) + status kunci
//   PATCH  /api/v1/transactions/:id    ubah menu/qty/metode bayar (hanya jika belum terkunci)
//   DELETE /api/v1/transactions/:id    hapus (hanya jika belum terkunci)
// Kunci dihitung di SERVER pada setiap request (lihat lib/staffRules.js -> lockState).
const router = Router();
const PAYMENTS = ["Tunai", "QRIS"];

const createSchema = z.object({
  mode: optOneOf("Mode", ["satuan", "batch"]),
  location_id: text("Lokasi berjualan", 10),
  payment_method: oneOf("Metode pembayaran", PAYMENTS),
});

// Validasi PATCH ditulis manual (tanpa zod): klien hanya mengirim field yang berubah, dan zod 4
// menolak key yang hilang dengan pesan Inggris "expected nonoptional, received undefined".
// Hasil: { menu_id, qty, payment_method } dengan null untuk field yang tidak dikirim.
function parsePatch(b) {
  const body = b && typeof b === "object" ? b : {};
  const out = { menu_id: null, qty: null, payment_method: null };

  if (body.menu_id != null) {
    if (typeof body.menu_id !== "string" || !body.menu_id.trim())
      throw httpError(400, "VALIDATION_ERROR", "Menu tidak valid");
    out.menu_id = body.menu_id.trim();
  }
  if (body.qty != null) {
    if (!Number.isInteger(body.qty) || body.qty < 1 || body.qty > 100)
      throw httpError(
        400,
        "VALIDATION_ERROR",
        "Jumlah harus bilangan bulat 1–100",
      );
    out.qty = body.qty;
  }
  if (body.payment_method != null) {
    if (!PAYMENTS.includes(body.payment_method))
      throw httpError(
        400,
        "VALIDATION_ERROR",
        `Metode pembayaran harus ${PAYMENTS.join(" / ")}`,
      );
    out.payment_method = body.payment_method;
  }
  return out;
}

// Sengaja TIDAK menyertakan hpp_asumsi_total / staff_user_id (data internal).
const TX_COLS = `t.transaction_id, t.shift_id, t.transaction_timestamp::text AS ts, t.cart_id,
  t.location_id, t.menu_id, t.menu_name, t.category, t.unit_type, t.qty, t.unit_price,
  t.total_price, t.hpp_asumsi_total, t.payment_method, t.order_type, s.status AS shift_status`;
const TX_FROM = `FROM transactions t JOIN shifts s ON s.shift_id = t.shift_id`;

function present(r, w) {
  const lock = lockState(
    { txDate: r.ts.slice(0, 10), shiftStatus: r.shift_status },
    w,
    env.staffClosingTime,
  );
  return {
    transaction_id: r.transaction_id,
    shift_id: r.shift_id,
    time: r.ts.slice(11, 16),
    timestamp: r.ts.slice(0, 19),
    location_id: r.location_id,
    menu_id: r.menu_id,
    menu_name: r.menu_name,
    category: r.category,
    unit_type: r.unit_type,
    qty: r.qty,
    unit_price: r.unit_price,
    total_price: r.total_price,
    payment_method: r.payment_method,
    order_type: r.order_type,
    shift_status: r.shift_status,
    editable: lock.editable,
    lock_reason: lock.reason,
    lock_message: lock.message,
  };
}

const snapshot = (r) => ({
  menu_id: r.menu_id,
  menu_name: r.menu_name,
  qty: r.qty,
  unit_price: r.unit_price,
  total_price: r.total_price,
  payment_method: r.payment_method,
  order_type: r.order_type,
});

async function loadMenu(q) {
  const { rows } = await q(
    `SELECT menu_id, menu_name, category, unit_type, price, hpp_asumsi, is_available FROM menu`,
  );
  return Object.fromEntries(rows.map((m) => [m.menu_id, m]));
}

async function audit(q, { tx, action, userId, before, after }) {
  await q(
    `INSERT INTO transaction_audit_log
       (transaction_id, shift_id, action, actor_user_id, before_data, after_data)
     VALUES ($1,$2,$3,$4,$5,$6)`,
    [
      tx.transaction_id,
      tx.shift_id,
      action,
      userId,
      JSON.stringify(before),
      after ? JSON.stringify(after) : null,
    ],
  );
}

/** Ambil transaksi milik gerobak staf, lalu pastikan belum terkunci. 404 bila bukan miliknya. */
async function loadEditable(q, id, cartId, w) {
  const { rows } = await q(
    `SELECT ${TX_COLS} ${TX_FROM} WHERE t.transaction_id = $1 AND t.cart_id = $2`,
    [id, cartId],
  );
  const tx = rows[0];
  if (!tx) throw httpError(404, "NOT_FOUND", "Transaksi tidak ditemukan");
  const lock = lockState(
    { txDate: tx.ts.slice(0, 10), shiftStatus: tx.shift_status },
    w,
    env.staffClosingTime,
  );
  if (!lock.editable) throw httpError(403, "TX_LOCKED", lock.message);
  return tx;
}

// ---------------------------------------------------------------- POST
router.post("/", async (req, res, next) => {
  try {
    const body = parseBody(createSchema, req.body);
    const items = parseItems(req.body?.items);

    const out = await retryOnConflict(() =>
      withTransaction(async (q) => {
        const w = wibParts(now());
        const cartId = req.staff.cart_id;
        const closing = closingInfo(w, env.staffClosingTime);
        if (closing.is_closed) {
          throw httpError(
            409,
            "DAY_CLOSED",
            `Sudah lewat jam closing (${closing.closing_time}). Transaksi baru tidak bisa disimpan.`,
          );
        }
        await closeStaleShifts(q, cartId, w.date, env.staffClosingTime);
        const shift = await findActiveShift(q, cartId);
        if (!shift) {
          throw httpError(
            409,
            "NO_ACTIVE_SHIFT",
            "Mulai shift dulu sebelum mencatat transaksi.",
          );
        }
        if (body.location_id !== shift.location_id) {
          throw httpError(
            409,
            "LOCATION_MISMATCH",
            "Lokasi berbeda dengan shift yang sedang berjalan. Selesaikan shift untuk pindah lokasi.",
          );
        }

        const lines = planNewLines(items, await loadMenu(q));
        const last = await q(
          `SELECT transaction_id FROM transactions
            WHERE transaction_id LIKE 'TRX-%' ORDER BY transaction_id DESC LIMIT 1`,
        );
        let lastId = last.rows[0]?.transaction_id ?? null;
        const ids = [];
        for (const l of lines) {
          const id = nextSeqId("TRX-", lastId, 6);
          lastId = id;
          await q(
            `INSERT INTO transactions
               (transaction_id, shift_id, staff_user_id, transaction_timestamp, cart_id, location_id,
                menu_id, menu_name, category, unit_type, qty, unit_price, total_price,
                hpp_asumsi_total, payment_method, order_type)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
            [
              id,
              shift.shift_id,
              req.staff.user_id,
              w.ts,
              cartId,
              shift.location_id,
              l.menu_id,
              l.menu_name,
              l.category,
              l.unit_type,
              l.qty,
              l.unit_price,
              l.total_price,
              l.hpp_asumsi_total,
              body.payment_method,
              l.order_type,
            ],
          );
          ids.push(id);
        }
        return {
          transaction_id: ids[0],
          transaction_ids: ids,
          shift_id: shift.shift_id,
          total_qty: lines.reduce((a, l) => a + l.qty, 0),
          total_price: lines.reduce((a, l) => a + l.total_price, 0),
        };
      }),
    );
    res.status(201).json(out);
  } catch (e) {
    next(e);
  }
});

// ----------------------------------------------------------------- GET
router.get("/", async (req, res, next) => {
  try {
    const t = now();
    const w = wibParts(t);
    const date = req.query.date ?? w.date;
    if (!isRealDate(date)) {
      throw httpError(
        400,
        "VALIDATION_ERROR",
        "Tanggal harus berformat YYYY-MM-DD",
      );
    }
    const cartId = req.staff.cart_id;
    await closeStaleShifts(query, cartId, w.date, env.staffClosingTime);

    const [txs, shifts] = await Promise.all([
      query(
        `SELECT ${TX_COLS} ${TX_FROM}
          WHERE t.cart_id = $1 AND t.transaction_timestamp >= $2 AND t.transaction_timestamp < $3
          ORDER BY t.transaction_timestamp DESC, t.transaction_id DESC`,
        [cartId, `${date} 00:00:00`, `${addDays(date, 1)} 00:00:00`],
      ),
      query(
        `SELECT ${SHIFT_COLS} FROM shifts WHERE cart_id = $1 AND shift_date = $2 ORDER BY start_time`,
        [cartId, date],
      ),
    ]);
    const rows = txs.rows.map((r) => present(r, w));
    const byShift = new Map();
    for (const r of txs.rows) {
      if (!byShift.has(r.shift_id)) byShift.set(r.shift_id, []);
      byShift.get(r.shift_id).push(r);
    }
    res.json({
      date,
      is_today: date === w.date,
      server_time: t.toISOString(),
      closing: closingInfo(w, env.staffClosingTime),
      summary: summarize(txs.rows),
      shifts: shifts.rows.map((s) => ({
        ...s,
        summary: summarize(byShift.get(s.shift_id) ?? []),
      })),
      rows,
    });
  } catch (e) {
    next(e);
  }
});

// --------------------------------------------------------------- PATCH
router.patch("/:id", async (req, res, next) => {
  try {
    const patch = parsePatch(req.body);
    if (
      patch.menu_id === null &&
      patch.qty === null &&
      patch.payment_method === null
    ) {
      throw httpError(400, "VALIDATION_ERROR", "Tidak ada data yang diubah");
    }
    const clean = Object.fromEntries(
      Object.entries(patch).filter(([, v]) => v !== null),
    );

    const out = await withTransaction(async (q) => {
      const w = wibParts(now());
      const tx = await loadEditable(q, req.params.id, req.staff.cart_id, w);
      const { next: nx, changed } = planEdit(tx, clean, await loadMenu(q));
      if (!changed) return { changed: false, row: present(tx, w) };

      await q(
        `UPDATE transactions
            SET menu_id = $2, menu_name = $3, category = $4, unit_type = $5, qty = $6,
                unit_price = $7, total_price = $8, hpp_asumsi_total = $9,
                payment_method = $10, order_type = $11
          WHERE transaction_id = $1`,
        [
          tx.transaction_id,
          nx.menu_id,
          nx.menu_name,
          nx.category,
          nx.unit_type,
          nx.qty,
          nx.unit_price,
          nx.total_price,
          nx.hpp_asumsi_total,
          nx.payment_method,
          nx.order_type,
        ],
      );
      await audit(q, {
        tx,
        action: "update",
        userId: req.staff.user_id,
        before: snapshot(tx),
        after: snapshot(nx),
      });
      return { changed: true, row: present({ ...tx, ...nx }, w) };
    });
    res.json(out);
  } catch (e) {
    next(e);
  }
});

// -------------------------------------------------------------- DELETE
router.delete("/:id", async (req, res, next) => {
  try {
    const out = await withTransaction(async (q) => {
      const w = wibParts(now());
      const tx = await loadEditable(q, req.params.id, req.staff.cart_id, w);
      await q(`DELETE FROM transactions WHERE transaction_id = $1`, [
        tx.transaction_id,
      ]);
      await audit(q, {
        tx,
        action: "delete",
        userId: req.staff.user_id,
        before: snapshot(tx),
        after: null,
      });
      return { transaction_id: tx.transaction_id, deleted: true };
    });
    res.json(out);
  } catch (e) {
    next(e);
  }
});

export default router;
