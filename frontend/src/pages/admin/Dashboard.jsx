import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Card from "../../components/Card.jsx";
import CartMap from "../../components/CartMap.jsx";
import AiPanel from "../../components/AiPanel.jsx";
import Kpi from "../../components/Kpi.jsx";
import GpsToggle from "../../components/GpsToggle.jsx";
import PlaceholderBadge from "../../components/PlaceholderBadge.jsx";
import { useApi } from "../../lib/useApi.js";
import {
  FLEET_PLACEHOLDER,
  RECENT_TX_PLACEHOLDER,
  useResource,
} from "../../lib/adminData.js";
import { downloadCsv } from "../../lib/csv.js";
import { cartLabel, num, persen, ringkas, rupiah } from "../../lib/format.js";

const AMBER = "#E67E22";
const TX_STATUS = { tersimpan: ["Tersimpan", "bg-emerald-soft text-emerald"] };
const TX_COLUMNS = [
  { label: "Waktu", value: (r) => r.time },
  { label: "Gerobak", value: (r) => cartLabel(r.cart_id) },
  { label: "Staf", value: (r) => r.staff_alias },
  { label: "Menu", value: (r) => r.items },
  { label: "Bayar", value: (r) => r.payment_method },
  { label: "Total (Rp)", value: (r) => r.total_idr },
];

export default function Dashboard() {
  // Data analitik: endpoint DS yang sudah ada (mock sekarang, SQL nanti).
  const sum = useApi("/dashboard/summary");
  const loc = useApi("/dashboard/locations-and-carts");
  const peak = useApi("/dashboard/peak-hours");
  // Data operasional hari ini: belum ada endpoint -> placeholder (lihat lib/adminData.js).
  const fleet = useResource("/admin/fleet", FLEET_PLACEHOLDER);
  const tx = useResource(
    "/admin/transactions/recent?limit=4",
    RECENT_TX_PLACEHOLDER,
  );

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
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0">
        <p className="text-[11px] tracking-widest text-muted">
          OPERASIONAL / RINGKASAN
        </p>
        <div className="mt-1 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-3xl text-espresso sm:text-4xl">
              Pantau hari, racik strategi.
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
            label="Omzet"
            value={rupiah(kpi.total_revenue_idr)}
            hint={`Margin kotor ${persen(kpi.gross_margin_pct)}%`}
          />
          <Kpi
            label="Cup terjual"
            value={`${num(kpi.total_cups_sold)} Cup`}
            hint={`+ ${num(kpi.total_bottles_sold)} botol`}
          />
          <Kpi
            label="Gerobak aktif"
            value={fleet.data ? `${active}/${fleetCarts.length} Gerobak` : "—"}
            hint={fleet.data ? `${fleetCarts.length - active} belum aktif` : ""}
            hintClass="text-muted"
            badge={
              <PlaceholderBadge
                show={fleet.isPlaceholder}
                endpoint="/admin/fleet"
              />
            }
          />
          <Kpi
            label="Jam ramai"
            value={`${top.hour}:00`}
            hint={`rata-rata ${top.cups} cup/jam`}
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
                    {carts.map((c) => (
                      <Cell
                        key={c.cart_id}
                        fill={
                          c.cart_id === bestCart.cart_id ? AMBER : "#F2B880"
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
                <LineChart data={hourly}>
                  <CartesianGrid vertical={false} stroke="#0000000d" />
                  <XAxis
                    dataKey="hour"
                    tickLine={false}
                    axisLine={false}
                    fontSize={12}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    fontSize={11}
                    width={32}
                  />
                  <Tooltip
                    formatter={(v) => `${v} cup/jam`}
                    labelFormatter={(h) => `Pukul ${h}:00`}
                  />
                  <Line
                    type="monotone"
                    dataKey="cups"
                    stroke={AMBER}
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Card
            title="Gerobak di Batam"
            action={
              <span className="text-xs font-semibold text-emerald">
                {loc.data.location_ranking.length} titik
              </span>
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
                endpoint="/admin/fleet"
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
            <ul className="divide-y divide-black/5">
              {fleetCarts.map((c) => (
                <li
                  key={c.cart_id}
                  className="flex items-center justify-between gap-3 py-2.5 text-sm"
                >
                  <span>
                    <b>{cartLabel(c.cart_id)}</b>{" "}
                    <span className="text-muted">{c.staff_alias}</span>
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
            <div className="flex items-center gap-2">
              <PlaceholderBadge
                show={tx.isPlaceholder}
                endpoint="/admin/transactions/recent"
              />
              <button
                onClick={() =>
                  downloadCsv("transaksi-terbaru.csv", TX_COLUMNS, txRows)
                }
                disabled={!txRows.length}
                className="rounded-xl border border-black/10 px-3 py-2 text-xs font-semibold hover:bg-sand disabled:opacity-40"
              >
                Ekspor CSV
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
            <div className="overflow-x-auto">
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
                      <th key={h} className="px-3 py-2">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {txRows.map((r, i) => {
                    const [label, cls] = TX_STATUS[r.status] ?? [
                      r.status,
                      "bg-sand text-muted",
                    ];
                    return (
                      <tr key={i} className="border-t border-black/5">
                        <td className="px-3 py-3">{r.time}</td>
                        <td className="px-3 py-3">
                          {cartLabel(r.cart_id)} · {r.staff_alias}
                        </td>
                        <td className="px-3 py-3">{r.items}</td>
                        <td className="px-3 py-3">{r.payment_method}</td>
                        <td className="px-3 py-3 font-semibold">
                          {rupiah(r.total_idr)}
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${cls}`}
                          >
                            {label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {txRows.length > 0 && (
            <p className="mt-3 text-[11px] text-muted">
              Menampilkan {txRows.length} dari {num(tx.data.total_today)}{" "}
              transaksi hari ini
            </p>
          )}
        </Card>
      </div>

      {/* Bagian AI dikerjakan divisi lain: hanya AiPanel.jsx + endpoint /ai/chat yang perlu disentuh. */}
      <AiPanel carts={carts} />
    </div>
  );
}
