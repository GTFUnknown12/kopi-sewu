import { useState } from "react";
import Card from "../../components/Card.jsx";
import Kpi from "../../components/Kpi.jsx";
import Reveal from "../../components/Reveal.jsx";
import StaffAccounts from "../../components/StaffAccounts.jsx";
import CartAuthToggle from "../../components/admin/CartAuthToggle.jsx";
import { EmptyState } from "../../components/admin/bits.jsx";
import { LoadState, PageHeader, Pill, SegTabs } from "../../components/ui.jsx";
import { useApi, useAutoReload } from "../../lib/useApi.js";
import { EP } from "../../lib/endpoints.js";
import { cartLabel, num, rupiah, tgl } from "../../lib/format.js";

const STATUS = {
  aktif: ["Aktif", "ok"],
  offline: ["Offline", "muted"],
  diblokir: ["Izin dicabut", "bad"],
};
const FILTERS = [
  ["semua", "Semua"],
  ["bertugas", "Aktif"],
  ["tidak", "Tidak aktif"],
];
const dtField =
  "min-h-9 rounded-xl border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-espresso focus-visible:outline-2 focus-visible:outline-amber";

function CartCard({ c, dayLabel, onChanged }) {
  const [open, setOpen] = useState(false);
  const [label, tone] = STATUS[c.status] ?? STATUS.offline;
  const pct =
    Math.min(100, Math.round((c.cups_sold_today / c.cup_capacity) * 100)) || 0;
  const hasGps =
    c.current_latitude != null &&
    c.current_longitude != null &&
    Number.isFinite(Number(c.current_latitude)) &&
    Number.isFinite(Number(c.current_longitude));
  const locationText = hasGps
    ? `${Number(c.current_latitude).toFixed(5)}, ${Number(c.current_longitude).toFixed(5)}`
    : (c.location_name ?? "Belum ada lokasi");
  return (
    <section className="rounded-2xl bg-white p-4 shadow-card sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-2xl text-espresso">{cartLabel(c.cart_id)}</h2>
          <p className="truncate text-xs text-muted">{c.cart_name}</p>
        </div>
        <Pill tone={tone}>{label}</Pill>
      </div>
      <p className="mt-3 text-sm font-semibold text-espresso">
        {c.staff.length
          ? c.staff.map((s) => s.full_name).join(", ")
          : c.staff_alias}
      </p>
      <p className="mt-1 text-xs text-muted">
        {c.shift_label
          ? `Shift ${dayLabel}: ${c.shift_label}`
          : `Tidak ada shift ${dayLabel}`}
      </p>
      <p className="text-xs text-muted">
        {hasGps ? "GPS staf: " : c.location_live ? "Lokasi: " : "Lokasi terakhir: "}
        {locationText}
      </p>
      <div className="mt-4 flex items-baseline justify-between text-xs">
        <span className="text-muted">Terjual / kapasitas</span>
        <span className="font-bold tabular-nums text-espresso">
          {num(c.cups_sold_today)}/{num(c.cup_capacity)} cup
        </span>
      </div>
      <div
        className="mt-1.5 h-2 overflow-hidden rounded-full bg-amber-soft"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Penjualan ${cartLabel(c.cart_id)}`}
      >
        <div
          className="bg-gradient-amber h-full rounded-full"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="mt-3 flex items-center justify-between rounded-xl bg-cream px-3 py-2">
        <span className="text-xs font-semibold text-muted">Izin tampil</span>
        <CartAuthToggle
          cartId={c.cart_id}
          name={c.cart_name}
          initial={c.is_authorized}
          onChanged={onChanged}
        />
      </div>
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="mt-3 min-h-11 w-full rounded-xl border border-line text-sm font-semibold text-espresso hover:bg-sand focus-visible:outline-2 focus-visible:outline-amber"
      >
        {open ? "Tutup detail" : "Lihat detail"}
      </button>
      {open && (
        <dl className="mt-3 space-y-1.5 text-xs">
          {[
            [
              "Akun staf",
              c.staff.length
                ? c.staff.map((s) => `${s.full_name} (${s.user_id})`).join(", ")
                : "Belum ada akun",
            ],
            ["Basis", c.home_location_name ?? "—"],
            ["Area", c.area ?? "—"],
            [`Omzet ${dayLabel}`, rupiah(c.revenue_today_idr)],
            [`Transaksi ${dayLabel}`, num(c.transactions_today)],
            [
              "Transaksi terakhir",
              c.last_transaction_at
                ? `${tgl(c.last_transaction_at.slice(0, 10))} ${c.last_transaction_at.slice(11, 16)}`
                : "—",
            ],
            [
              "Posisi GPS terakhir",
              c.last_updated_at
                ? `${tgl(c.last_updated_at.slice(0, 10))} ${c.last_updated_at.slice(11, 16)}`
                : "Belum pernah",
            ],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3">
              <dt className="shrink-0 text-muted">{k}</dt>
              <dd className="text-right font-semibold text-espresso">{v}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

export default function Fleet() {
  const [date, setDate] = useState("");
  const fleet = useApi(`${EP.fleet}${date ? `?date=${date}` : ""}`);
  useAutoReload(fleet.reload, 20000);
  const [filter, setFilter] = useState("semua");
  const d = fleet.data;

  if (fleet.error) return <LoadState error={fleet.error} />;
  if (!d) return <LoadState />;

  const dayLabel = d.is_today ? "hari ini" : tgl(d.date);
  const carts = d.carts;
  const list = carts.filter(
    (c) =>
      filter === "semua" || (filter === "bertugas") === (c.status === "aktif"),
  );

  return (
    <div className="mx-auto max-w-[1100px]">
      <PageHeader
        eyebrow="OPERASIONAL / GEROBAK & STAF"
        title="Kelola armada, pantau barista."
        subtitle={`Status armada langsung dari database • performa ${dayLabel}`}
        right={
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              aria-label="Tanggal performa"
              className={dtField}
              value={d.date}
              max={d.today}
              onChange={(e) => setDate(e.target.value)}
            />
            {!d.is_today && (
              <button className={dtField} onClick={() => setDate("")}>
                Hari ini
              </button>
            )}
            {d.latest_data_date && d.latest_data_date !== d.date && (
              <button
                className={dtField}
                onClick={() => setDate(d.latest_data_date)}
              >
                Data terakhir: {tgl(d.latest_data_date, false)}
              </button>
            )}
          </div>
        }
      />

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <Kpi
          icon="truck"
          label="Total armada"
          value={`${d.totals.carts} Gerobak`}
          hint={`${d.totals.active} aktif sekarang${d.totals.blocked ? `, ${d.totals.blocked} izin dicabut` : ""}`}
          hintClass="text-muted"
        />
        <Kpi
          icon="receipt"
          label={`Transaksi ${dayLabel}`}
          value={num(d.totals.transactions)}
          hint={`${num(carts.filter((c) => c.shifts_today).length)} unit beroperasi`}
          hintClass="text-muted"
        />
        <Kpi
          accent
          icon="coffee"
          label={`Cup terjual ${dayLabel}`}
          value={`${num(d.totals.cups)} Cup`}
          hint={`Omzet ${rupiah(d.totals.revenue)}`}
        />
      </div>

      {d.totals.transactions === 0 && (
        <p
          role="status"
          className="mt-3 rounded-xl bg-amber-soft px-3 py-2 text-xs text-espresso"
        >
          Belum ada transaksi pada {dayLabel}.{" "}
          {d.latest_data_date && (
            <>
              Data terakhir di database: <b>{tgl(d.latest_data_date)}</b> —
              pilih tanggal itu untuk melihat performanya.
            </>
          )}
        </p>
      )}

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {carts.map((c, index) => (
          <Reveal
            key={c.cart_id}
            repeat
            delay={Math.min(index * 60, 240)}
            className="min-w-0"
          >
            <CartCard
              c={c}
              dayLabel={dayLabel}
              onChanged={fleet.reload}
            />
          </Reveal>
        ))}
      </div>

      <Card
        title="Daftar unit & penugasan"
        subtitle={`Akun staf, area tugas, dan performa ${dayLabel}`}
        className="mt-4"
        action={
          <SegTabs
            value={filter}
            onChange={setFilter}
            options={FILTERS}
            label="Filter unit"
          />
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="bg-cream text-left text-[11px] tracking-wider text-muted">
                {[
                  "UNIT",
                  "AKUN STAF",
                  "STATUS",
                  "AREA",
                  "IZIN TAMPIL",
                  `PERFORMA ${dayLabel.toUpperCase()}`,
                ].map((h) => (
                  <th key={h} className="px-3 py-2 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.map((c) => {
                const [label, tone] = STATUS[c.status];
                return (
                  <tr key={c.cart_id} className="border-t border-line">
                    <td className="px-3 py-3">
                      <p className="font-semibold">{cartLabel(c.cart_id)}</p>
                      <p className="text-[11px] text-muted">{c.default_mode}</p>
                    </td>
                    <td className="px-3 py-3">
                      {c.staff.length ? (
                        c.staff.map((s) => (
                          <p key={s.user_id} className="text-sm">
                            {s.full_name}{" "}
                            <span className="text-[11px] text-muted">
                              @{s.username}
                            </span>
                          </p>
                        ))
                      ) : (
                        <span className="text-xs text-muted">
                          Alias: {c.staff_alias} (belum ada akun)
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <Pill tone={tone}>{label}</Pill>
                    </td>
                    <td className="px-3 py-3">{c.area ?? "—"}</td>
                    <td className="px-3 py-3">
                      <CartAuthToggle
                        cartId={c.cart_id}
                        name={c.cart_name}
                        initial={c.is_authorized}
                        onChanged={fleet.reload}
                      />
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-bold tabular-nums">
                        {num(c.cups_sold_today)} cup
                      </p>
                      <p className="text-[11px] text-muted">
                        {rupiah(c.revenue_today_idr)}
                      </p>
                    </td>
                  </tr>
                );
              })}
              {!list.length && (
                <tr>
                  <td colSpan={6}>
                    <EmptyState>Tidak ada unit pada filter ini.</EmptyState>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <StaffAccounts carts={carts} />
    </div>
  );
}
