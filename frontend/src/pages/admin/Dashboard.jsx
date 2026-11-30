import { useMemo } from "react";
import {
  Area,
  AreaChart,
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
import CartMap from "../../components/CartMap.jsx";
import AiPanel from "../../components/AiPanel.jsx";
import Kpi from "../../components/Kpi.jsx";
import Icon from "../../components/Icon.jsx";
import GpsToggle from "../../components/GpsToggle.jsx";
import PlaceholderBadge from "../../components/PlaceholderBadge.jsx";
import {
  ChartTip,
  LoadState,
  PageHeader,
  Pill,
  btnGhost,
} from "../../components/ui.jsx";
import { useApi } from "../../lib/useApi.js";
import {
  FLEET_PLACEHOLDER,
  RECENT_TX_PLACEHOLDER,
  useResource,
} from "../../lib/adminData.js";
import { EP } from "../../lib/endpoints.js";
import { downloadCsv } from "../../lib/csv.js";
import { cartLabel, num, persen, ringkas, rupiah } from "../../lib/format.js";

const AMBER = "#E67E22";
const AMBER_LIGHT = "#F2B880";
const TX_STATUS = { tersimpan: ["Tersimpan", "ok"] };
const TX_COLUMNS = [
  { label: "Waktu", value: (r) => r.time },
  { label: "Gerobak", value: (r) => cartLabel(r.cart_id) },
  { label: "Staf", value: (r) => r.staff_alias },
  { label: "Menu", value: (r) => r.items },
  { label: "Bayar", value: (r) => r.payment_method },
  { label: "Total (Rp)", value: (r) => r.total_idr },
];
const axis = { tickLine: false, axisLine: false, tick: { fill: "#7a6a60" } };

export default function Dashboard() {
  // Data analitik: endpoint DS yang sudah ada (mock sekarang, SQL nanti).
  const sum = useApi(EP.summary);
  const loc = useApi(EP.dashLocations);
  const peak = useApi(EP.peakHours);
  // Data operasional hari ini: belum ada endpoint -> placeholder (lihat lib/adminData.js & lib/endpoints.js).
  const fleet = useResource(EP.fleet, FLEET_PLACEHOLDER);
  const tx = useResource(EP.recentTx(4), RECENT_TX_PLACEHOLDER);

  const hourly = useMemo(() => {
    if (!peak.data) return [];
    const acc = {};
    for (const r of peak.data.heatmap)
      (acc[r.hour] ??= []).push(r.avg_cups_per_shift_hour);
    return Object.entries(acc).map(([h, v]) => ({
      hour: String(h).padStart(2, "0"),
      cups: +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2),
    }));
  }, [peak.data]);

  const loading = sum.loading || loc.loading || peak.loading;
  const error = sum.error || loc.error || peak.error;
  if (loading || error) return <LoadState error={error} />;

  const { kpi, meta } = sum.data;
  const carts = loc.data.cart_comparison;
  const top = hourly.reduce((a, b) => (b.cups > a.cups ? b : a), hourly[0]);
  const bestCart = carts.reduce((a, b) =>
    b.total_revenue_idr > a.total_revenue_idr ? b : a,
  );
  const fleetCarts = fleet.data?.carts ?? [];
  const active = fleetCarts.filter((c) => c.status === "aktif").length;
  const txRows = tx.data?.rows ?? [];

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0">
        <PageHeader
          eyebrow="OPERASIONAL / RINGKASAN"
          title="Pantau hari, racik strategi."
          subtitle={`Periode ${meta.start_date} s.d. ${meta.end_date} • Semua gerobak di Batam`}
          right={<Pill tone="warn">Data Simulasi Capstone (Agt–Okt 2026)</Pill>}
        />

        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Kpi
            accent
            icon="wallet"
            label="Omzet"
            value={rupiah(kpi.total_revenue_idr)}
            hint={`Margin kotor ${persen(kpi.gross_margin_pct)}%`}
          />
          <Kpi
            icon="coffee"
            label="Cup terjual"
            value={`${num(kpi.total_cups_sold)} Cup`}
            hint={`+ ${num(kpi.total_bottles_sold)} botol`}
            hintClass="text-muted"
          />
          <Kpi
            icon="truck"
            label="Gerobak aktif"
            value={fleet.data ? `${active}/${fleetCarts.length} Gerobak` : "—"}
            hint={fleet.data ? `${fleetCarts.length - active} belum aktif` : ""}
            hintClass="text-muted"
            badge={
              fleet.isPlaceholder ? (
                <PlaceholderBadge endpoint={EP.fleet} />
              ) : undefined
            }
          />
          <Kpi
            icon="clock"
            label="Jam ramai"
            value={`${top.hour}:00`}
            hint={`rata-rata ${top.cups} cup/jam`}
            hintClass="text-muted"
          />
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Card
            title="Omzet per gerobak"
            subtitle="Perbandingan total omzet periode"
          >
            <div className="h-56">
              <ResponsiveContainer>
                <BarChart
                  data={carts.map((c) => ({
                    name: cartLabel(c.cart_id),
                    v: c.total_revenue_idr,
                    id: c.cart_id,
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
                  <Bar dataKey="v" radius={[6, 6, 0, 0]} maxBarSize={44}>
                    {carts.map((c) => (
                      <Cell
                        key={c.cart_id}
                        fill={
                          c.cart_id === bestCart.cart_id ? AMBER : AMBER_LIGHT
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card
            title="Ritme penjualan"
            subtitle="Rata-rata cup per jam operasional"
          >
            <div className="h-56">
              <ResponsiveContainer>
                <AreaChart
                  data={hourly}
                  margin={{ left: -16, right: 4, top: 6 }}
                >
                  <defs>
                    <linearGradient id="peakFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={AMBER} stopOpacity={0.35} />
                      <stop offset="100%" stopColor={AMBER} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    vertical={false}
                    stroke="#3e272312"
                    strokeDasharray="3 3"
                  />
                  <XAxis
                    dataKey="hour"
                    fontSize={12}
                    interval="preserveStartEnd"
                    {...axis}
                  />
                  <YAxis fontSize={11} width={36} {...axis} />
                  <Tooltip
                    content={
                      <ChartTip
                        format={(v, l) => `Pukul ${l}:00 · ${v} cup/jam`}
                      />
                    }
                  />
                  <Area
                    type="monotone"
                    dataKey="cups"
                    stroke={AMBER}
                    strokeWidth={2.5}
                    fill="url(#peakFill)"
                    dot={{ r: 3, fill: AMBER }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Card
            title="Gerobak di Batam"
            action={
              <Pill tone="ok">{loc.data.location_ranking.length} titik</Pill>
            }
          >
            <CartMap locations={loc.data.location_ranking} />
          </Card>

          <Card
            title="Kontrol izin lokasi staf"
            subtitle="Kelola akses GPS browser per gerobak."
            action={
              <PlaceholderBadge
                show={fleet.isPlaceholder}
                endpoint={EP.fleet}
              />
            }
          >
            {fleet.loading && <p className="text-sm text-muted">Memuat…</p>}
            {fleet.error && (
              <p
                role="alert"
                className="rounded-xl bg-red-soft p-3 text-xs text-red"
              >
                Gagal memuat: {fleet.error}
              </p>
            )}
            <ul className="divide-y divide-line">
              {fleetCarts.map((c) => (
                <li
                  key={c.cart_id}
                  className="flex min-h-14 items-center justify-between gap-3 py-2 text-sm"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`size-2 shrink-0 rounded-full ${c.status === "aktif" ? "bg-emerald" : "bg-black/25"}`}
                    />
                    <span className="min-w-0">
                      <b className="text-espresso">{cartLabel(c.cart_id)}</b>
                      <span className="block truncate text-xs text-muted">
                        {c.staff_alias}
                      </span>
                    </span>
                  </span>
                  <GpsToggle
                    staffId={c.staff_id}
                    name={c.staff_alias}
                    initial={c.gps_allowed}
                  />
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <Card
          title="Transaksi terbaru"
          subtitle="Transaksi tercatat hari ini"
          className="mt-4"
          action={
            <div className="flex flex-wrap items-center gap-2">
              <PlaceholderBadge
                show={tx.isPlaceholder}
                endpoint="/admin/transactions/recent"
              />
              <button
                onClick={() =>
                  downloadCsv("transaksi-terbaru.csv", TX_COLUMNS, txRows)
                }
                disabled={!txRows.length}
                className={btnGhost}
              >
                <Icon name="download" size={14} /> Ekspor CSV
              </button>
            </div>
          }
        >
          {tx.error && (
            <p
              role="alert"
              className="rounded-xl bg-red-soft p-3 text-xs text-red"
            >
              Gagal memuat: {tx.error}
            </p>
          )}
          {!tx.loading && !tx.error && !txRows.length && (
            <p className="py-6 text-center text-sm text-muted">
              Belum ada transaksi hari ini.
            </p>
          )}
          {txRows.length > 0 && (
            <>
              {/* HP: kartu ringkas */}
              <ul className="divide-y divide-line md:hidden">
                {txRows.map((r, i) => {
                  const [label, tone] = TX_STATUS[r.status] ?? [
                    r.status,
                    "muted",
                  ];
                  return (
                    <li
                      key={i}
                      className="flex items-start justify-between gap-3 py-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-espresso">
                          {cartLabel(r.cart_id)}{" "}
                          <span className="font-medium text-muted">
                            · {r.staff_alias}
                          </span>
                        </p>
                        <p className="truncate text-xs text-muted">{r.items}</p>
                        <p className="mt-1 flex items-center gap-2 text-[11px] text-muted">
                          <span className="tabular-nums">{r.time}</span>
                          <Pill
                            tone={r.payment_method === "QRIS" ? "dark" : "ok"}
                          >
                            {r.payment_method}
                          </Pill>
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-extrabold tabular-nums text-espresso">
                          {rupiah(r.total_idr)}
                        </p>
                        <Pill tone={tone} className="mt-1">
                          {label}
                        </Pill>
                      </div>
                    </li>
                  );
                })}
              </ul>
              {/* Tablet/desktop: tabel */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[620px] text-sm">
                  <thead>
                    <tr className="bg-cream text-left text-[11px] tracking-wider text-muted">
                      {[
                        "WAKTU",
                        "GEROBAK",
                        "MENU / CUP",
                        "BAYAR",
                        "TOTAL",
                        "STATUS",
                      ].map((h) => (
                        <th key={h} className="px-3 py-2 font-semibold">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {txRows.map((r, i) => {
                      const [label, tone] = TX_STATUS[r.status] ?? [
                        r.status,
                        "muted",
                      ];
                      return (
                        <tr
                          key={i}
                          className="border-t border-line hover:bg-cream"
                        >
                          <td className="px-3 py-3 tabular-nums text-muted">
                            {r.time}
                          </td>
                          <td className="px-3 py-3">
                            {cartLabel(r.cart_id)} · {r.staff_alias}
                          </td>
                          <td className="px-3 py-3">{r.items}</td>
                          <td className="px-3 py-3">
                            <Pill
                              tone={r.payment_method === "QRIS" ? "dark" : "ok"}
                            >
                              {r.payment_method}
                            </Pill>
                          </td>
                          <td className="px-3 py-3 font-bold tabular-nums">
                            {rupiah(r.total_idr)}
                          </td>
                          <td className="px-3 py-3">
                            <Pill tone={tone}>{label}</Pill>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-[11px] text-muted">
                Menampilkan {txRows.length} dari {num(tx.data.total_today)}{" "}
                transaksi hari ini
              </p>
            </>
          )}
        </Card>
      </div>

      {/* Bagian AI dikerjakan divisi lain: hanya AiPanel.jsx + lib/aiChat.js + endpoint /ai/chat yang perlu disentuh. */}
      <AiPanel
        carts={carts}
        dateRange={{ start: meta.start_date, end: meta.end_date }}
      />
    </div>
  );
}
