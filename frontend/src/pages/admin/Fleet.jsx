import { useState } from "react";
import Card from "../../components/Card.jsx";
import Kpi from "../../components/Kpi.jsx";
import GpsToggle from "../../components/GpsToggle.jsx";
import StaffAccounts from "../../components/StaffAccounts.jsx";
import PlaceholderBadge from "../../components/PlaceholderBadge.jsx";
import { LoadState, PageHeader, Pill, SegTabs } from "../../components/ui.jsx";
import { FLEET_PLACEHOLDER, useResource } from "../../lib/adminData.js";
import { EP } from "../../lib/endpoints.js";
import { cartLabel, num, rupiah } from "../../lib/format.js";

const STATUS = {
  aktif: ["Aktif", "ok"],
  offline: ["Offline", "muted"],
  maintenance: ["Maintenance", "warn"],
};
const FILTERS = [
  ["semua", "Semua"],
  ["bertugas", "Bertugas"],
  ["tidak", "Tidak bertugas"],
];

function CartCard({ c }) {
  const [open, setOpen] = useState(false);
  const [label, tone] = STATUS[c.status] ?? STATUS.offline;
  const pct =
    Math.min(100, Math.round((c.cups_sold_today / c.cup_capacity) * 100)) || 0;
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
        {c.staff_alias}
      </p>
      <p className="mt-1 text-xs text-muted">
        {c.shift_label ?? "Tidak ada shift"}
      </p>
      <p className="text-xs text-muted">
        {c.location_name ?? "Belum ada lokasi"}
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
        aria-label={`Penjualan ${cartLabel(c.cart_id)} hari ini`}
      >
        <div
          className="bg-gradient-amber h-full rounded-full"
          style={{ width: `${pct}%` }}
        />
      </div>
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="mt-4 min-h-11 w-full rounded-xl border border-line text-sm font-semibold text-espresso hover:bg-sand focus-visible:outline-2 focus-visible:outline-amber"
      >
        {open ? "Tutup detail" : "Lihat detail"}
      </button>
      {open && (
        <dl className="mt-3 space-y-1.5 text-xs">
          {[
            ["ID staf", c.staff_id],
            ["Area tugas", c.area ?? "—"],
            ["Omzet hari ini", rupiah(c.revenue_today_idr)],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3">
              <dt className="text-muted">{k}</dt>
              <dd className="font-semibold text-espresso">{v}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

export default function Fleet() {
  const fleet = useResource(EP.fleet, FLEET_PLACEHOLDER);
  const [filter, setFilter] = useState("semua");

  if (fleet.loading || fleet.error) return <LoadState error={fleet.error} />;

  const carts = fleet.data.carts;
  const active = carts.filter((c) => c.status === "aktif");
  const cupsToday = carts.reduce((a, c) => a + c.cups_sold_today, 0);
  const revToday = carts.reduce((a, c) => a + c.revenue_today_idr, 0);
  const staff = carts.filter(
    (c) =>
      filter === "semua" || (filter === "bertugas") === (c.status === "aktif"),
  );

  return (
    <div className="mx-auto max-w-[1100px]">
      <PageHeader
        eyebrow="OPERASIONAL / GEROBAK & STAF"
        title="Kelola armada, pantau barista."
        subtitle="Status armada dan akses lokasi staf hari ini • Semua gerobak di Batam"
        right={
          <PlaceholderBadge show={fleet.isPlaceholder} endpoint={EP.fleet} />
        }
      />

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <Kpi
          icon="truck"
          label="Total armada"
          value={`${carts.length} Gerobak`}
          hint={`${active.length} beroperasi, ${carts.length - active.length} belum aktif`}
          hintClass="text-muted"
        />
        <Kpi
          icon="users"
          label="Staf bertugas"
          value={`${active.length}/${carts.length} Staf`}
          hint="Berdasarkan status armada hari ini"
          hintClass="text-muted"
        />
        <Kpi
          accent
          icon="coffee"
          label="Cup terjual hari ini"
          value={`${num(cupsToday)} Cup`}
          hint={`Omzet ${rupiah(revToday)}`}
        />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {carts.map((c) => (
          <CartCard key={c.cart_id} c={c} />
        ))}
      </div>

      <Card
        title="Manajemen staf"
        subtitle="Akses lokasi, area tugas, dan performa barista hari ini"
        className="mt-4"
        action={
          <SegTabs
            value={filter}
            onChange={setFilter}
            options={FILTERS}
            label="Filter staf"
          />
        }
      >
        {/* HP: kartu */}
        <ul className="divide-y divide-line md:hidden">
          {staff.map((c) => (
            <li key={c.cart_id} className="py-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-espresso">{c.staff_alias}</p>
                  <p
                    className={`text-[11px] font-semibold ${c.status === "aktif" ? "text-emerald" : "text-muted"}`}
                  >
                    {c.status === "aktif" ? "Bertugas" : "Tidak bertugas"} ·{" "}
                    {cartLabel(c.cart_id)}
                  </p>
                  <p className="text-xs text-muted">{c.area ?? "—"}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-bold tabular-nums">
                    {num(c.cups_sold_today)} cup
                  </p>
                  <p className="text-[11px] text-muted">
                    {rupiah(c.revenue_today_idr)}
                  </p>
                </div>
              </div>
              <div className="mt-2 flex items-center justify-between rounded-xl bg-cream px-3 py-2">
                <span className="text-xs font-semibold text-muted">
                  Izin GPS
                </span>
                <GpsToggle
                  staffId={c.staff_id}
                  name={c.staff_alias}
                  initial={c.gps_allowed}
                />
              </div>
            </li>
          ))}
          {!staff.length && (
            <li className="py-8 text-center text-sm text-muted">
              Tidak ada staf pada filter ini.
            </li>
          )}
        </ul>

        {/* Tablet/desktop: tabel */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="bg-cream text-left text-[11px] tracking-wider text-muted">
                {[
                  "ID STAF",
                  "ALIAS STAF",
                  "UNIT",
                  "AREA TUGAS",
                  "IZIN GPS",
                  "PERFORMA HARI INI",
                ].map((h) => (
                  <th key={h} className="px-3 py-2 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {staff.map((c) => (
                <tr key={c.cart_id} className="border-t border-line">
                  <td className="px-3 py-3 text-muted">{c.staff_id}</td>
                  <td className="px-3 py-3">
                    <p className="font-semibold">{c.staff_alias}</p>
                    <p
                      className={`text-[11px] font-semibold ${c.status === "aktif" ? "text-emerald" : "text-muted"}`}
                    >
                      {c.status === "aktif" ? "Bertugas" : "Tidak bertugas"}
                    </p>
                  </td>
                  <td className="px-3 py-3 font-semibold">
                    {cartLabel(c.cart_id)}
                  </td>
                  <td className="px-3 py-3">{c.area ?? "—"}</td>
                  <td className="px-3 py-3">
                    <GpsToggle
                      staffId={c.staff_id}
                      name={c.staff_alias}
                      initial={c.gps_allowed}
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
              ))}
              {!staff.length && (
                <tr>
                  <td colSpan={6} className="px-3 py-8 text-center text-muted">
                    Tidak ada staf pada filter ini.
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
