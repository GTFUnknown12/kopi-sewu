import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Card from "../../components/Card.jsx";
import Kpi from "../../components/Kpi.jsx";
import { useApi } from "../../lib/useApi.js";
import { downloadCsv } from "../../lib/csv.js";
import { cartLabel, num, persen, ringkas, rupiah } from "../../lib/format.js";

const BULAN = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];
const bulan = (m) => BULAN[Number(m.slice(5, 7)) - 1];
const STATUS = {
  cocok: ["Cocok", "bg-emerald-soft text-emerald"],
  perlu_cek: ["Perlu cek", "bg-amber-soft text-amber"],
  selisih_tinggi: ["Selisih tinggi", "bg-red-soft text-red"],
  data_tidak_lengkap: ["Data tidak lengkap", "bg-sand text-muted"],
};
const CART_COLS = [
  {
    label: "Gerobak",
    value: (c) => `${cartLabel(c.cart_id)} · ${c.staff_alias}`,
  },
  { label: "Shift", value: (c) => c.total_shifts },
  { label: "Cup terjual", value: (c) => c.total_cups_sold },
  { label: "Omzet (Rp)", value: (c) => c.total_revenue_idr },
  { label: "Omzet per jam (Rp)", value: (c) => c.avg_revenue_per_hour_idr },
  {
    label: "Akurasi rekonsiliasi (%)",
    value: (c) => c.reconciliation_accuracy_pct,
  },
];
const DAY_COLS = [
  { label: "Tanggal", value: (d) => d.date },
  { label: "Transaksi", value: (d) => d.transactions },
  { label: "Cup terjual", value: (d) => d.cups_sold },
  { label: "Botol terjual", value: (d) => d.bottles_sold },
  { label: "Omzet (Rp)", value: (d) => d.revenue_idr },
];
const th = "px-3 py-2 text-[11px] font-semibold tracking-wider";

export default function Reports() {
  const sum = useApi("/dashboard/summary");
  const loc = useApi("/dashboard/locations-and-carts");
  const menus = useApi("/dashboard/top-menus");
  const rec = useApi("/dashboard/reconciliation");
  const [tab, setTab] = useState("gerobak");

  const loading = sum.loading || loc.loading || menus.loading || rec.loading;
  const error = sum.error || loc.error || menus.error || rec.error;
  if (loading) return <p className="p-6 text-sm text-muted">Memuat data…</p>;
  if (error)
    return (
      <p
        role="alert"
        className="m-4 rounded-xl bg-red-soft p-4 text-sm text-red"
      >
        Gagal memuat data: {error}. Pastikan backend berjalan.
      </p>
    );

  const { kpi, meta, monthly_trend: monthly, daily_trend: daily } = sum.data;
  const carts = loc.data.cart_comparison;
  const top5 = [...menus.data.menus]
    .sort((a, b) => b.qty_sold - a.qty_sold)
    .slice(0, 5);
  const r = rec.data.summary;
  const days = Math.max(daily.length, 1);
  const last = monthly.at(-1);
  const prev = monthly.at(-2);
  const mom = prev
    ? ((last.revenue_idr - prev.revenue_idr) / prev.revenue_idr) * 100
    : null;
  const dailyRows = daily.slice(-14).reverse();
  const tot = carts.reduce(
    (a, c) => ({
      shifts: a.shifts + c.total_shifts,
      cups: a.cups + c.total_cups_sold,
      rev: a.rev + c.total_revenue_idr,
    }),
    { shifts: 0, cups: 0, rev: 0 },
  );

  const exportTab = () =>
    tab === "gerobak"
      ? downloadCsv("rekap-per-gerobak.csv", CART_COLS, carts)
      : downloadCsv("rekap-harian.csv", DAY_COLS, dailyRows);

  return (
    <div className="mx-auto max-w-[1100px]">
      <p className="text-[11px] tracking-widest text-muted">
        OPERASIONAL / LAPORAN
      </p>
      <div className="mt-1 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl text-espresso sm:text-4xl">
            Rekap performa, baca peluang.
          </h1>
          <p className="mt-1 text-sm text-muted">
            Periode {meta.start_date} s.d. {meta.end_date} • Semua gerobak di
            Batam
          </p>
        </div>
        <span className="rounded-full bg-amber-soft px-3 py-1.5 text-xs font-semibold text-amber">
          Data Simulasi Capstone (Agt–Okt 2026)
        </span>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi
          label="Total pendapatan"
          value={rupiah(kpi.total_revenue_idr)}
          hint={`Margin kotor ${persen(kpi.gross_margin_pct)}%`}
        />
        <Kpi
          label="Total cup terjual"
          value={`${num(kpi.total_cups_sold)} Cup`}
          hint={`Rata-rata ${num(Math.round(kpi.total_cups_sold / days))} cup/hari`}
          hintClass="text-muted"
        />
        <Kpi
          label="Metode pembayaran"
          value={`${persen(kpi.qris_share_pct)}% QRIS`}
          hint={`${persen(kpi.cash_share_pct)}% Tunai • ${num(kpi.unknown_payment_transactions)} transaksi tanpa metode`}
          hintClass="text-muted"
        >
          <div
            className="mt-2 h-1.5 overflow-hidden rounded-full bg-black/10"
            role="img"
            aria-label={`QRIS ${persen(kpi.qris_share_pct)} persen`}
          >
            <div
              className="h-full bg-amber"
              style={{ width: `${kpi.qris_share_pct}%` }}
            />
          </div>
        </Kpi>
        <Kpi
          label="Rata-rata transaksi"
          value={rupiah(kpi.avg_order_value_idr)}
          hint={`${num(kpi.total_transactions)} transaksi`}
          hintClass="text-muted"
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[3fr_2fr]">
        <Card
          title="Tren pendapatan bulanan"
          subtitle={`${bulan(monthly[0].month)} – ${bulan(last.month)} 2026`}
          action={
            mom != null && (
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${mom >= 0 ? "bg-emerald-soft text-emerald" : "bg-red-soft text-red"}`}
              >
                {mom >= 0 ? "+" : ""}
                {persen(mom.toFixed(1))}% MoM
              </span>
            )
          }
        >
          <div className="h-60">
            <ResponsiveContainer>
              <BarChart
                data={monthly.map((m) => ({
                  name: bulan(m.month),
                  v: m.revenue_idr,
                }))}
              >
                <CartesianGrid vertical={false} stroke="#0000000d" />
                <XAxis
                  dataKey="name"
                  tickLine={false}
                  axisLine={false}
                  fontSize={12}
                />
                <YAxis
                  tickFormatter={(v) => ringkas(v)}
                  tickLine={false}
                  axisLine={false}
                  fontSize={11}
                  width={44}
                />
                <Tooltip
                  formatter={(v) => rupiah(v)}
                  cursor={{ fill: "#0000000a" }}
                />
                <Bar dataKey="v" radius={[6, 6, 0, 0]}>
                  {monthly.map((m, i) => (
                    <Cell
                      key={m.month}
                      fill={i === monthly.length - 1 ? "#E67E22" : "#F2B880"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card
          title="Top 5 menu terlaris"
          subtitle="Urut jumlah terjual • persen = kontribusi omzet"
        >
          <ol className="space-y-4">
            {top5.map((m, i) => (
              <li key={m.menu_id}>
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="font-semibold">
                    {i + 1}. {m.menu_name}
                  </span>
                  <span className="text-xs text-muted">
                    {num(m.qty_sold)} {m.unit_type} ·{" "}
                    <b className="text-dark">{persen(m.revenue_share_pct)}%</b>
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-amber-soft">
                  <div
                    className="h-full rounded-full bg-amber"
                    style={{
                      width: `${(m.qty_sold / top5[0].qty_sold) * 100}%`,
                    }}
                  />
                </div>
              </li>
            ))}
          </ol>
        </Card>
      </div>

      <Card
        title="Status rekonsiliasi shift"
        subtitle={`${num(r.total_shifts)} shift • total selisih ${num(r.total_cup_diff)} cup`}
        className="mt-4"
      >
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            ["cocok", r.matched_shifts],
            ["perlu_cek", r.perlu_cek_shifts],
            ["selisih_tinggi", r.high_discrepancy_shifts],
            ["data_tidak_lengkap", r.incomplete_shifts],
          ].map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-cream p-4">
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS[k][1]}`}
              >
                {STATUS[k][0]}
              </span>
              <p className="mt-3 font-display text-2xl text-espresso">
                {num(v)}
              </p>
              <p className="text-xs text-muted">shift</p>
            </div>
          ))}
        </div>
      </Card>

      <Card
        title="Tabel rekapitulasi"
        subtitle={
          tab === "gerobak"
            ? "Seluruh periode, per unit gerobak"
            : "14 hari terakhir pada periode data"
        }
        className="mt-4"
        action={
          <div className="flex items-center gap-2">
            <div
              className="flex rounded-xl bg-sand p-1 text-xs font-semibold"
              role="group"
              aria-label="Jenis rekap"
            >
              {[
                ["gerobak", "Rekap per gerobak"],
                ["harian", "Rekap harian"],
              ].map(([k, label]) => (
                <button
                  key={k}
                  onClick={() => setTab(k)}
                  aria-pressed={tab === k}
                  className={`rounded-lg px-3 py-1.5 ${tab === k ? "bg-white text-dark shadow-sm" : "text-muted"}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              onClick={exportTab}
              className="rounded-xl border border-black/10 px-3 py-2 text-xs font-semibold hover:bg-sand"
            >
              Ekspor CSV
            </button>
          </div>
        }
      >
        <div className="overflow-x-auto">
          {tab === "gerobak" ? (
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="bg-cream text-muted">
                  <th className={`${th} text-left`}>GEROBAK</th>
                  {[
                    "SHIFT",
                    "CUP TERJUAL",
                    "OMZET",
                    "OMZET / JAM",
                    "AKURASI REKONSILIASI",
                  ].map((h) => (
                    <th key={h} className={`${th} text-right`}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {carts.map((c) => (
                  <tr key={c.cart_id} className="border-t border-black/5">
                    <td className="px-3 py-3 font-semibold">
                      {cartLabel(c.cart_id)}{" "}
                      <span className="font-normal text-muted">
                        · {c.staff_alias}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right">
                      {num(c.total_shifts)}
                    </td>
                    <td className="px-3 py-3 text-right">
                      {num(c.total_cups_sold)}
                    </td>
                    <td className="px-3 py-3 text-right font-bold">
                      {rupiah(c.total_revenue_idr)}
                    </td>
                    <td className="px-3 py-3 text-right text-muted">
                      {rupiah(c.avg_revenue_per_hour_idr)}
                    </td>
                    <td className="px-3 py-3 text-right">
                      {persen(c.reconciliation_accuracy_pct)}%
                    </td>
                  </tr>
                ))}
                <tr className="border-t-2 border-black/10 font-bold">
                  <td className="px-3 py-3">Total</td>
                  <td className="px-3 py-3 text-right">{num(tot.shifts)}</td>
                  <td className="px-3 py-3 text-right">{num(tot.cups)}</td>
                  <td className="px-3 py-3 text-right">{rupiah(tot.rev)}</td>
                  <td className="px-3 py-3 text-right text-muted">—</td>
                  <td className="px-3 py-3 text-right text-muted">—</td>
                </tr>
              </tbody>
            </table>
          ) : (
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="bg-cream text-muted">
                  <th className={`${th} text-left`}>TANGGAL</th>
                  {["TRANSAKSI", "CUP", "BOTOL", "OMZET"].map((h) => (
                    <th key={h} className={`${th} text-right`}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {dailyRows.map((d) => (
                  <tr key={d.date} className="border-t border-black/5">
                    <td className="px-3 py-3">{d.date}</td>
                    <td className="px-3 py-3 text-right">
                      {num(d.transactions)}
                    </td>
                    <td className="px-3 py-3 text-right">{num(d.cups_sold)}</td>
                    <td className="px-3 py-3 text-right">
                      {num(d.bottles_sold)}
                    </td>
                    <td className="px-3 py-3 text-right font-bold">
                      {rupiah(d.revenue_idr)}
                    </td>
                  </tr>
                ))}
                {!dailyRows.length && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-3 py-8 text-center text-muted"
                    >
                      Data belum tersedia untuk periode ini.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </Card>
    </div>
  );
}
