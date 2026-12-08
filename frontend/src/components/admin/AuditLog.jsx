import Card from "../Card.jsx";
import Icon from "../Icon.jsx";
import { EmptyState } from "./bits.jsx";
import { Pill } from "../ui.jsx";
import { useApi } from "../../lib/useApi.js";
import { EP } from "../../lib/endpoints.js";
import { cartLabel, num, rupiah, tgl } from "../../lib/format.js";

/** Ubah catatan teknis (sebelum/sesudah) menjadi kalimat biasa untuk pemilik. */
function describe(r) {
  const b = r.before ?? {};
  const a = r.after ?? {};
  const item = `${num(b.qty ?? 0)} ${b.menu_name ?? "menu"}`;
  if (r.action === "delete")
    return `Menghapus transaksi: ${item} (${rupiah(b.total_price ?? 0)}).`;
  const parts = [];
  if (a.menu_name && a.menu_name !== b.menu_name)
    parts.push(`menu ${b.menu_name} → ${a.menu_name}`);
  if (a.qty != null && a.qty !== b.qty)
    parts.push(`jumlah ${num(b.qty)} → ${num(a.qty)}`);
  if (a.payment_method && a.payment_method !== b.payment_method)
    parts.push(`pembayaran ${b.payment_method} → ${a.payment_method}`);
  if (a.total_price != null && a.total_price !== b.total_price)
    parts.push(`total ${rupiah(b.total_price)} → ${rupiah(a.total_price)}`);
  return parts.length
    ? `Mengubah ${parts.join(", ")}.`
    : "Menyimpan ulang transaksi tanpa perubahan angka.";
}

/**
 * Riwayat koreksi dari kasir (ubah/hapus). Staf hanya boleh mengoreksi transaksi hari ini selama shift
 * masih berjalan; di sini pemilik bisa melihat siapa mengubah apa.
 */
export default function AuditLog() {
  const res = useApi(`${EP.transactionsAudit}?limit=15`);
  const d = res.data;
  return (
    <Card
      className="mt-4"
      title="Koreksi transaksi oleh staf"
      subtitle="Kasir boleh mengubah atau menghapus transaksi hari ini selama shift berjalan. Semua koreksi tercatat di sini."
    >
      {res.error ? (
        <p
          role="alert"
          className="rounded-2xl bg-red-soft p-3 text-sm text-red"
        >
          Riwayat koreksi belum bisa dimuat: {res.error}
        </p>
      ) : !d ? (
        <div
          className="h-24 animate-pulse rounded-2xl bg-black/5"
          aria-busy="true"
          aria-label="Memuat riwayat koreksi"
        />
      ) : !d.available ? (
        <EmptyState>
          Riwayat koreksi belum aktif. Jalankan migrasi database
          001_staff_transaction_lock.sql.
        </EmptyState>
      ) : !d.rows.length ? (
        <EmptyState>
          Belum ada transaksi yang diubah atau dihapus. Semua catatan kasir
          masih asli.
        </EmptyState>
      ) : (
        <ul className="divide-y divide-line">
          {d.rows.map((r) => (
            <li key={r.audit_id} className="flex items-start gap-3 py-2.5">
              <span
                className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg ${r.action === "delete" ? "bg-red-soft text-red" : "bg-amber-soft text-amber-deep"}`}
              >
                <Icon
                  name={r.action === "delete" ? "alert" : "refresh"}
                  size={16}
                />
              </span>
              <div className="min-w-0 flex-1 text-sm">
                <p className="text-espresso">
                  <b>{r.actor_name ?? "Staf"}</b>
                  {r.cart_id && (
                    <span className="text-muted">
                      {" "}
                      · {cartLabel(r.cart_id)}
                    </span>
                  )}
                </p>
                <p className="text-espresso">{describe(r)}</p>
                <p className="mt-0.5 text-[11px] text-muted">
                  {tgl(r.at.slice(0, 10))} {r.at.slice(11, 16)} WIB ·{" "}
                  {r.transaction_id}
                </p>
              </div>
              <Pill tone={r.action === "delete" ? "bad" : "warn"}>
                {r.action === "delete" ? "Dihapus" : "Diubah"}
              </Pill>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
