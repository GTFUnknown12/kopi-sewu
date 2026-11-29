import { useState } from "react";
import Card from "../../components/Card.jsx";
import Kpi from "../../components/Kpi.jsx";
import GpsToggle from "../../components/GpsToggle.jsx";
import PlaceholderBadge from "../../components/PlaceholderBadge.jsx";
import { FLEET_PLACEHOLDER, useResource } from "../../lib/adminData.js";
import { cartLabel, num, rupiah } from "../../lib/format.js";

const STATUS = {
  aktif: ["Aktif", "bg-emerald-soft text-emerald"],
  offline: ["Offline", "bg-sand text-muted"],
  maintenance: ["Maintenance", "bg-amber-soft text-amber"],
};
const FILTERS = [
  ["semua", "Semua"],
  ["bertugas", "Bertugas"],
  ["tidak", "Tidak bertugas"],
];

function CartCard({ c }) {
  const [open, setOpen] = useState(false);
  const [label, cls] = STATUS[c.status] ?? STATUS.offline;
  const pct =
    Math.min(100, Math.round((c.cups_sold_today / c.cup_capacity) * 100)) || 0;
  return (
    <section className="rounded-[20px] bg-white p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-2xl text-espresso">{cartLabel(c.cart_id)}</h2>
          <p className="text-xs text-muted">{c.cart_name}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${cls}`}>
          {label}
        </span>
      </div>
      <p className="mt-3 text-sm font-semibold">{c.staff_alias}</p>
      <p className="mt-1 text-xs text-muted">
        {c.shift_label ?? "Tidak ada shift"}
      </p>
      <p className="text-xs text-muted">
        {c.location_name ?? "Belum ada lokasi"}
      </p>
      <div className="mt-4 flex items-baseline justify-between text-xs">
        <span className="text-muted">Terjual / kapasitas</span>
        <span className="font-bold">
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
          className="h-full rounded-full bg-amber"
          style={{ width: `${pct}%` }}
        />
      </div>
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="mt-4 w-full rounded-xl border border-black/10 py-2.5 text-sm font-semibold hover:bg-sand"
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
              <dd className="font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

export default function Fleet() {
  const fleet = useResource("/admin/fleet", FLEET_PLACEHOLDER);
  const [filter, setFilter] = useState("semua");

  if (fleet.loading)
    return <p className="p-6 text-sm text-muted">Memuat data…</p>;
  if (fleet.error)
    return (
      <p
        role="alert"
        className="m-4 rounded-xl bg-red-soft p-4 text-sm text-red"
      >
        Gagal memuat data: {fleet.error}. Pastikan backend berjalan.
      </p>
    );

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
      <p className="text-[11px] tracking-widest text-muted">
        OPERASIONAL / GEROBAK & STAF
      </p>
      <div className="mt-1 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl text-espresso sm:text-4xl">
            Kelola armada, pantau barista.
          </h1>
          <p className="mt-1 text-sm text-muted">
            Status armada dan akses lokasi staf hari ini • Semua gerobak di
            Batam
          </p>
        </div>
        <PlaceholderBadge show={fleet.isPlaceholder} endpoint="/admin/fleet" />
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <Kpi
          label="Total armada"
          value={`${carts.length} Gerobak`}
          hint={`${active.length} beroperasi, ${carts.length - active.length} belum aktif`}
          hintClass="text-muted"
        />
        <Kpi
          label="Staf bertugas"
          value={`${active.length}/${carts.length} Staf`}
          hint="Berdasarkan status armada hari ini"
          hintClass="text-muted"
        />
        <Kpi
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
          <div
            className="flex rounded-xl bg-sand p-1 text-xs font-semibold"
            role="group"
            aria-label="Filter staf"
          >
            {FILTERS.map(([k, label]) => (
              <button
                key={k}
                onClick={() => setFilter(k)}
                aria-pressed={filter === k}
                className={`rounded-lg px-3 py-1.5 ${filter === k ? "bg-white text-dark shadow-sm" : "text-muted"}`}
              >
                {label}
              </button>
            ))}
          </div>
        }
      >
        <div className="overflow-x-auto">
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
                  <th key={h} className="px-3 py-2">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {staff.map((c) => (
                <tr key={c.cart_id} className="border-t border-black/5">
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
                    <p className="font-bold">{num(c.cups_sold_today)} cup</p>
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
    </div>
  );
}
