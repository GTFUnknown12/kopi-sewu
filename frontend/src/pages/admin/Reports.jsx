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
import Icon from "../../components/Icon.jsx";
import {
  ChartTip,
  LoadState,
  PageHeader,
  Pill,
  SegTabs,
  btnGhost,
} from "../../components/ui.jsx";
import { useApi } from "../../lib/useApi.js";
import { EP } from "../../lib/endpoints.js";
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
  cocok: ["Cocok", "ok"],
  perlu_cek: ["Perlu cek", "warn"],
  selisih_tinggi: ["Selisih tinggi", "bad"],
  data_tidak_lengkap: ["Data tidak lengkap", "muted"],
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
const axis = { tickLine: false, axisLine: false, tick: { fill: "#7a6a60" } };

export default function Reports() {
  const sum = useApi(EP.summary);
  const loc = useApi(EP.dashLocations);
  const menus = useApi(EP.topMenus);
  const rec = useApi(EP.reconciliation);
  const [tab, setTab] = useState("gerobak");

  const loading = sum.loading || loc.loading || menus.loading || rec.loading;
  const error = sum.error || loc.error || menus.error || rec.error;
  if (loading || error) return <LoadState error={error} />;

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
      <PageHeader
        eyebrow="OPERASIONAL / LAPORAN"
        title="Rekap performa, baca peluang."
        subtitle={`Periode ${meta.start_date} s.d. ${meta.end_date} • Semua gerobak di Batam`}
        right={<Pill tone="warn">Data Simulasi Capstone (Agt–Okt 2026)</Pill>}
      />

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi
          accent
          icon="wallet"
          label="Total pendapatan"
          value={rupiah(kpi.total_revenue_idr)}
          hint={`Margin kotor ${persen(kpi.gross_margin_pct)}%`}
        />
        <Kpi
          icon="coffee"
          label="Total cup terjual"
          value={`${num(kpi.total_cups_sold)} Cup`}
          hint={`Rata-rata ${num(Math.round(kpi.total_cups_sold / days))} cup/hari`}
          hintClass="text-muted"
        />
        <Kpi
          icon="qr"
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
              className="bg-gradient-amber h-full"
              style={{ width: `${kpi.qris_share_pct}%` }}
            />
          </div>
        </Kpi>
        <Kpi
          icon="receipt"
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
              <Pill tone={mom >= 0 ? "ok" : "bad"}>
                {mom >= 0 ? "+" : ""}
                {persen(mom.toFixed(1))}% MoM
              </Pill>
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
                margin={{ left: -8, right: 4, top: 6 }}
              >
                <CartesianGrid
                  vertical={false}
                  stroke="#3e272312"
                  strokeDasharray="3 3"
                />
                <XAxis dataKey="name" fontSize={12} {...axis} />
                <YAxis
                  tickFormatter={ringkas}
                  fontSize={11}
                  width={44}
                  {...axis}
                />
                <Tooltip
                  cursor={{ fill: "#fdebd7" }}
                  content={
                    <ChartTip format={(v, l) => `${l} · ${rupiah(v)}`} />
                  }
                />
                <Bar dataKey="v" radius={[6, 6, 0, 0]} maxBarSize={56}>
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
                  <span className="min-w-0 truncate font-semibold text-espresso">
                    {i + 1}. {m.menu_name}
                  </span>
                  <span className="shrink-0 text-xs text-muted">
                    {num(m.qty_sold)} {m.unit_type} ·{" "}
                    <b className="text-espresso">
                      {persen(m.revenue_share_pct)}%
                    </b>
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-amber-soft">
                  <div
                    className="bg-gradient-amber h-full rounded-full"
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
              <Pill tone={STATUS[k][1]}>{STATUS[k][0]}</Pill>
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
          <div className="flex flex-wrap items-center gap-2">
            <SegTabs
              value={tab}
              onChange={setTab}
              label="Jenis rekap"
              options={[
                ["gerobak", "Per gerobak"],
                ["harian", "Harian"],
              ]}
            />
            <button onClick={exportTab} className={btnGhost}>
              <Icon name="download" size={14} /> Ekspor CSV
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
                  <tr key={c.cart_id} className="border-t border-line">
                    <td className="px-3 py-3 font-semibold">
                      {cartLabel(c.cart_id)}{" "}
                      <span className="font-normal text-muted">
                        · {c.staff_alias}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      {num(c.total_shifts)}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      {num(c.total_cups_sold)}
                    </td>
                    <td className="px-3 py-3 text-right font-bold tabular-nums">
                      {rupiah(c.total_revenue_idr)}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums text-muted">
                      {rupiah(c.avg_revenue_per_hour_idr)}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      {persen(c.reconciliation_accuracy_pct)}%
                    </td>
                  </tr>
                ))}
                <tr className="border-t-2 border-black/10 font-bold">
                  <td className="px-3 py-3">Total</td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {num(tot.shifts)}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {num(tot.cups)}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {rupiah(tot.rev)}
                  </td>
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
                  <tr key={d.date} className="border-t border-line">
                    <td className="px-3 py-3">{d.date}</td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      {num(d.transactions)}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      {num(d.cups_sold)}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      {num(d.bottles_sold)}
                    </td>
                    <td className="px-3 py-3 text-right font-bold tabular-nums">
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
