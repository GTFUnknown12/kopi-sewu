import { useState } from "react";
import Icon from "../Icon.jsx";
import { Sheet } from "./Overlays.jsx";
import { PaymentPicker } from "./Pos.jsx";
import {
  deleteTransaction,
  geserTanggal,
  getDayTransactions,
  tanggalLabel,
  updateTransaction,
  useRemote,
} from "../../lib/staffData.js";
import { rupiah } from "../../lib/format.js";

function LockBanner({ data, isToday }) {
  if (!isToday)
    return (
      <Notice tone="muted" icon="lock">
        Riwayat tanggal lampau hanya bisa dilihat, tidak bisa diubah.
      </Notice>
    );
  if (data.closing.is_closed)
    return (
      <Notice tone="red" icon="lock">
        Sudah lewat jam closing ({data.closing.closing_time}). Riwayat hari ini
        dikunci.
      </Notice>
    );
  if (!data.shifts.some((s) => s.status === "aktif"))
    return (
      <Notice tone="muted" icon="lock">
        Tidak ada shift yang berjalan. Transaksi shift yang sudah selesai
        dikunci.
      </Notice>
    );
  return (
    <Notice tone="green" icon="check">
      Transaksi shift yang sedang berjalan bisa diubah atau dihapus sampai jam
      closing {data.closing.closing_time} atau sampai shift diselesaikan.
    </Notice>
  );
}

function Notice({ tone, icon, children }) {
  const cls = {
    green: "border-emerald/30 bg-emerald-soft text-emerald",
    red: "border-red/25 bg-red-soft text-red",
    muted: "border-line bg-sand text-muted",
  }[tone];
  return (
    <div
      role="status"
      className={`mt-3 flex items-start gap-2.5 rounded-2xl border p-3 text-[13px] font-semibold ${cls}`}
    >
      <Icon name={icon} size={16} className="mt-0.5" />
      <p>{children}</p>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="min-w-0 rounded-xl bg-cream p-3">
      <div className="text-[11px] font-semibold text-muted">{label}</div>
      <div className="mt-0.5 truncate text-base font-extrabold tabular-nums text-espresso">
        {value}
      </div>
    </div>
  );
}

function EditSheet({ row, menu, onClose, onSaved, notify, reload }) {
  const [menuId, setMenuId] = useState(row.menu_id);
  const [qty, setQty] = useState(row.qty);
  const [pay, setPay] = useState(row.payment_method);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const options = menu.filter(
    (m) => m.is_available !== false || m.menu_id === row.menu_id,
  );
  const picked = menu.find((m) => m.menu_id === menuId);
  const unit = menuId === row.menu_id ? row.unit_price : (picked?.price ?? 0);
  const changed =
    menuId !== row.menu_id || qty !== row.qty || pay !== row.payment_method;

  const save = async () => {
    setBusy(true);
    setError("");
    const patch = {};
    if (menuId !== row.menu_id) patch.menu_id = menuId;
    if (qty !== row.qty) patch.qty = qty;
    if (pay !== row.payment_method) patch.payment_method = pay;
    try {
      await updateTransaction(row.transaction_id, patch);
      notify("success", "Transaksi diperbarui.");
      onSaved();
    } catch (e) {
      if (e.code === "TX_LOCKED") {
        notify("error", e.message);
        reload();
        onClose();
      } else setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet onClose={onClose} label="Ubah transaksi">
      <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-black/15 sm:hidden" />
      <h2 className="text-2xl text-espresso">Ubah transaksi</h2>
      <p className="mt-1 text-xs font-medium text-muted">
        {row.transaction_id} · {row.time} WIB
      </p>
      <div className="mt-3 space-y-4 rounded-2xl bg-white p-4 shadow-card">
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-muted">
            Menu
          </span>
          <select
            value={menuId}
            onChange={(e) => setMenuId(e.target.value)}
            className="h-12 w-full rounded-xl border-2 border-line bg-cream px-3 text-sm font-semibold text-espresso outline-none focus:border-amber"
          >
            {options.map((m) => (
              <option key={m.menu_id} value={m.menu_id}>
                {m.menu_name} · {rupiah(m.price)}
              </option>
            ))}
          </select>
        </label>
        <div>
          <div className="mb-1.5 text-xs font-semibold text-muted">Jumlah</div>
          <div className="flex items-center justify-between rounded-xl bg-cream p-1">
            <button
              type="button"
              aria-label="Kurangi jumlah"
              disabled={qty <= 1}
              onClick={() => setQty(qty - 1)}
              className="grid size-11 place-items-center rounded-lg bg-sand text-espresso disabled:opacity-40"
            >
              <Icon name="minus" size={20} strokeWidth={2.4} />
            </button>
            <span
              className="text-lg font-extrabold tabular-nums text-espresso"
              aria-live="polite"
            >
              {qty}
            </span>
            <button
              type="button"
              aria-label="Tambah jumlah"
              disabled={qty >= 100}
              onClick={() => setQty(qty + 1)}
              className="grid size-11 place-items-center rounded-lg bg-amber text-white disabled:opacity-40"
            >
              <Icon name="plus" size={20} strokeWidth={2.4} />
            </button>
          </div>
        </div>
        <PaymentPicker value={pay} onChange={setPay} />
        <div className="flex items-center justify-between border-t border-line pt-3 text-sm">
          <span className="font-semibold text-muted">Total baru</span>
          <span className="text-lg font-extrabold tabular-nums text-espresso">
            {rupiah(qty * unit)}
          </span>
        </div>
      </div>
      {error && (
        <p
          role="alert"
          className="mt-3 rounded-xl bg-red-soft p-3 text-sm font-semibold text-red"
        >
          {error}
        </p>
      )}
      <button
        type="button"
        disabled={!changed || busy}
        onClick={save}
        className="bg-gradient-amber mt-4 h-14 w-full rounded-xl text-base font-bold text-white shadow-cta active:scale-[.98] disabled:opacity-50"
      >
        {busy ? "Menyimpan…" : "Simpan Perubahan"}
      </button>
      <button
        type="button"
        onClick={onClose}
        className="mt-2 h-12 w-full rounded-xl text-sm font-bold text-muted"
      >
        Batal
      </button>
    </Sheet>
  );
}

function DeleteSheet({ row, onClose, onDeleted, notify, reload }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const go = async () => {
    setBusy(true);
    setError("");
    try {
      await deleteTransaction(row.transaction_id);
      notify("success", "Transaksi dihapus.");
      onDeleted();
    } catch (e) {
      if (e.code === "TX_LOCKED") {
        notify("error", e.message);
        reload();
        onClose();
      } else setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet onClose={onClose} label="Hapus transaksi">
      <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-black/15 sm:hidden" />
      <h2 className="text-2xl text-espresso">Hapus transaksi?</h2>
      <div className="mt-3 rounded-2xl bg-white p-4 shadow-card">
        <div className="text-sm font-bold text-espresso">
          {row.qty}× {row.menu_name}
        </div>
        <div className="mt-0.5 text-xs text-muted">
          {row.time} WIB · {row.payment_method} · {rupiah(row.total_price)}
        </div>
        <p className="mt-3 text-xs font-medium text-muted">
          Transaksi hilang dari omzet shift. Penghapusan tercatat di log
          perubahan.
        </p>
      </div>
      {error && (
        <p
          role="alert"
          className="mt-3 rounded-xl bg-red-soft p-3 text-sm font-semibold text-red"
        >
          {error}
        </p>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={go}
        className="mt-4 h-14 w-full rounded-xl bg-red text-base font-bold text-white active:scale-[.98] disabled:opacity-50"
      >
        {busy ? "Menghapus…" : "Ya, Hapus"}
      </button>
      <button
        type="button"
        onClick={onClose}
        className="mt-2 h-12 w-full rounded-xl text-sm font-bold text-muted"
      >
        Batal
      </button>
    </Sheet>
  );
}

/** Riwayat transaksi per hari. `today` = tanggal hari ini (WIB) dari server. */
export default function HistoryPanel({ today, menu, notify, onChanged }) {
  const [date, setDate] = useState(today);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const res = useRemote(() => getDayTransactions(date), [date]);
  const data = res.data;
  const isToday = date === today;

  const done = () => {
    setEditing(null);
    setDeleting(null);
    res.reload();
    onChanged();
  };

  return (
    <section className="rounded-2xl bg-white p-3 shadow-card xs:p-3.5 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          aria-label="Hari sebelumnya"
          onClick={() => setDate(geserTanggal(date, -1))}
          className="grid size-11 place-items-center rounded-xl bg-sand text-espresso active:scale-95"
        >
          <Icon name="chevronDown" size={18} className="rotate-90" />
        </button>
        <div className="min-w-0 text-center">
          <div className="truncate text-sm font-bold text-espresso">
            {tanggalLabel(date)}
          </div>
          <div className="text-[11px] font-semibold text-muted">
            {isToday ? (
              "Hari ini"
            ) : (
              <button
                type="button"
                onClick={() => setDate(today)}
                className="text-amber-deep underline"
              >
                Kembali ke hari ini
              </button>
            )}
          </div>
        </div>
        <button
          type="button"
          aria-label="Hari berikutnya"
          disabled={isToday}
          onClick={() => setDate(geserTanggal(date, 1))}
          className="grid size-11 place-items-center rounded-xl bg-sand text-espresso active:scale-95 disabled:opacity-30"
        >
          <Icon name="chevronDown" size={18} className="-rotate-90" />
        </button>
      </div>

      {res.error && !data && (
        <p
          role="alert"
          className="mt-4 rounded-xl bg-red-soft p-4 text-center text-sm font-medium text-red"
        >
          {res.error}{" "}
          <button
            type="button"
            onClick={res.reload}
            className="font-bold underline"
          >
            Coba lagi
          </button>
        </p>
      )}
      {(!data || data.date !== date) && !res.error && (
        <p className="mt-4 rounded-xl bg-cream p-6 text-center text-sm text-muted">
          Memuat riwayat…
        </p>
      )}

      {data && data.date === date && (
        <>
          <LockBanner data={data} isToday={isToday} />
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label="Transaksi" value={data.summary.transaction_count} />
            <Stat
              label="Terjual"
              value={`${data.summary.cups} cup${data.summary.bottles ? ` · ${data.summary.bottles} botol` : ""}`}
            />
            <Stat label="Omzet" value={rupiah(data.summary.omzet)} />
            <Stat
              label="Tunai · QRIS"
              value={`${rupiah(data.summary.tunai)} · ${rupiah(data.summary.qris)}`}
            />
          </div>

          {data.rows.length === 0 ? (
            <p className="mt-4 rounded-xl bg-cream p-6 text-center text-sm text-muted">
              Data belum tersedia untuk periode ini.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {data.rows.map((r) => (
                <li
                  key={r.transaction_id}
                  className="rounded-2xl border-2 border-line bg-cream p-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[13px] font-bold text-espresso">
                        {r.qty}× {r.menu_name}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-muted">
                        <span>{r.time} WIB</span>
                        <span className="rounded-full bg-sand px-2 py-0.5 font-bold text-espresso">
                          {r.payment_method}
                        </span>
                        {r.order_type === "bulk_order" && (
                          <span className="rounded-full bg-amber-soft px-2 py-0.5 font-bold text-amber-deep">
                            Bulk
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="shrink-0 text-right text-sm font-extrabold tabular-nums text-espresso">
                      {rupiah(r.total_price)}
                    </div>
                  </div>
                  <div className="mt-2 flex items-center justify-end gap-2">
                    {r.editable ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setEditing(r)}
                          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-amber/30 bg-amber-soft px-3 text-[13px] font-bold text-amber-deep active:scale-95"
                        >
                          <Icon name="edit" size={15} /> Ubah
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(r)}
                          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-red/25 bg-red-soft px-3 text-[13px] font-bold text-red active:scale-95"
                        >
                          <Icon name="trash" size={15} /> Hapus
                        </button>
                      </>
                    ) : (
                      <span
                        title={r.lock_message}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted"
                      >
                        <Icon name="lock" size={13} /> Dikunci
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {editing && (
        <EditSheet
          row={editing}
          menu={menu}
          notify={notify}
          reload={res.reload}
          onClose={() => setEditing(null)}
          onSaved={done}
        />
      )}
      {deleting && (
        <DeleteSheet
          row={deleting}
          notify={notify}
          reload={res.reload}
          onClose={() => setDeleting(null)}
          onDeleted={done}
        />
      )}
    </section>
  );
}
