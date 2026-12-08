import { useState } from "react";
import Card from "../Card.jsx";
import { Term } from "./Hint.jsx";
import { EmptyState } from "./bits.jsx";
import { useApi } from "../../lib/useApi.js";
import { EP } from "../../lib/endpoints.js";
import {
  bulanPanjang,
  delta,
  num,
  persen,
  rupiah,
  tgl,
} from "../../lib/format.js";

const METRICS = [
  {
    key: "revenue_idr",
    label: "Pemasukan (omzet)",
    hint: "Total uang yang masuk dari penjualan, sebelum dikurangi modal bahan.",
    fmt: rupiah,
  },
  {
    key: "profit_idr",
    label: "Untung kotor (perkiraan)",
    hint: "Pemasukan dikurangi modal bahan (HPP). Belum termasuk sewa, gaji, dan biaya lain.",
    fmt: rupiah,
  },
  {
    key: "transactions",
    label: "Jumlah transaksi",
    hint: "Berapa kali pelanggan membayar. Satu struk dihitung satu transaksi.",
    fmt: num,
  },
  {
    key: "qty",
    label: "Cup & botol terjual",
    hint: "Total semua minuman yang terjual, baik cup maupun botol.",
    fmt: num,
  },
  {
    key: "avg_per_tx_idr",
    label: "Rata-rata belanja",
    hint: "Pemasukan dibagi jumlah transaksi: berapa rupiah rata-rata tiap pelanggan membayar.",
    fmt: rupiah,
  },
  {
    key: "avg_revenue_per_day_idr",
    label: "Pemasukan per hari buka",
    hint: "Pemasukan dibagi jumlah hari yang ada penjualannya. Paling adil untuk membandingkan jika salah satu bulan datanya belum penuh.",
    fmt: rupiah,
  },
];

function Change({ cur, prev, fmt, hasPrev }) {
  if (!hasPrev)
    return (
      <span className="text-xs text-muted">Belum ada data bulan lalu</span>
    );
  const d = delta(cur, prev);
  if (d == null || Math.abs(d) < 0.05)
    return (
      <span className="text-xs font-semibold text-muted">
        Sama seperti bulan lalu
      </span>
    );
  const up = d > 0;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${up ? "bg-emerald-soft text-emerald" : "bg-red-soft text-red"}`}
    >
      <span aria-hidden>{up ? "▲" : "▼"}</span>
      {up ? "Naik" : "Turun"} {persen(Math.abs(d).toFixed(1))}%
      <span className="sr-only">, selisih {fmt(Math.abs(cur - prev))}</span>
    </span>
  );
}

function Tile({ m, cur, prev, curName, prevName, hasPrev }) {
  const a = cur[m.key];
  const b = prev[m.key];
  const max = Math.max(a, b, 1);
  return (
    <div className="min-w-0 rounded-2xl bg-cream p-3.5">
      <p className="text-xs font-semibold text-muted">
        <Term hint={m.hint}>{m.label}</Term>
      </p>
      <p className="mt-1 truncate font-display text-xl text-espresso">
        {m.fmt(a)}
      </p>
      <div className="mt-1">
        <Change cur={a} prev={b} fmt={m.fmt} hasPrev={hasPrev} />
      </div>
      <div className="mt-3 space-y-1.5" aria-hidden>
        <div className="flex items-center gap-2">
          <span className="w-16 shrink-0 text-[10px] font-semibold text-muted">
            {curName}
          </span>
          <span
            className="h-2.5 rounded-full bg-amber"
            style={{ width: `${Math.max((a / max) * 100, 2)}%` }}
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="w-16 shrink-0 text-[10px] font-semibold text-muted">
            {prevName}
          </span>
          <span
            className="h-2.5 rounded-full bg-[#d9c7b8]"
            style={{ width: `${Math.max((b / max) * 100, 2)}%` }}
          />
        </div>
      </div>
      <p className="mt-2 text-[11px] text-muted">
        {curName}: {m.fmt(a)} · {prevName}: {hasPrev ? m.fmt(b) : "—"}
      </p>
    </div>
  );
}

const shortMonth = (ym) => bulanPanjang(ym).split(" ")[0];

/**
 * Perbandingan cepat: bulan terpilih vs bulan sebelumnya.
 * "Bulan ini" = bulan terbaru yang punya data (bisa diganti lewat pilihan bulan).
 */
export default function MonthCompare() {
  const [month, setMonth] = useState("");
  const res = useApi(
    `${EP.transactionsCompare}${month ? `?month=${month}` : ""}`,
  );
  const d = res.data;

  const select = d?.months?.length ? (
    <label className="flex items-center gap-2 text-xs font-semibold text-muted">
      Bulan
      <select
        value={month || d.month}
        onChange={(e) => setMonth(e.target.value)}
        className="min-h-9 rounded-xl border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-espresso focus-visible:outline-2 focus-visible:outline-amber"
      >
        {d.months.map((m) => (
          <option key={m} value={m}>
            {bulanPanjang(m)}
          </option>
        ))}
      </select>
    </label>
  ) : null;

  let body;
  if (res.error) {
    body = (
      <p role="alert" className="rounded-2xl bg-red-soft p-3 text-sm text-red">
        Perbandingan belum bisa dimuat: {res.error}
      </p>
    );
  } else if (!d) {
    body = (
      <div
        className="h-40 animate-pulse rounded-2xl bg-black/5"
        aria-busy="true"
        aria-label="Memuat perbandingan"
      />
    );
  } else if (!d.current) {
    body = <EmptyState>Belum ada transaksi untuk dibandingkan.</EmptyState>;
  } else {
    const { current: cur, previous: prev } = d;
    const curName = shortMonth(cur.month);
    const prevName = shortMonth(prev.month);
    const hasPrev = prev.has_data;
    const dRev = delta(cur.revenue_idr, prev.revenue_idr);
    const partial = (s) =>
      s.has_data &&
      s.last_date &&
      Number(s.last_date.slice(8)) < s.days_in_month;

    let headline;
    if (!cur.has_data)
      headline = `Belum ada transaksi di ${bulanPanjang(cur.month)}.`;
    else if (!hasPrev)
      headline = `Pemasukan ${bulanPanjang(cur.month)} sebesar ${rupiah(cur.revenue_idr)}. Belum ada data ${bulanPanjang(prev.month)} sebagai pembanding.`;
    else if (dRev == null || Math.abs(dRev) < 0.05)
      headline = `Pemasukan ${curName} hampir sama dengan ${prevName}.`;
    else
      headline = `Pemasukan ${curName} ${dRev > 0 ? "naik" : "turun"} ${persen(Math.abs(dRev).toFixed(1))}% dibanding ${prevName}, atau ${dRev > 0 ? "lebih banyak" : "lebih sedikit"} ${rupiah(Math.abs(cur.revenue_idr - prev.revenue_idr))}.`;

    const tone =
      !hasPrev || !cur.has_data || dRev == null
        ? "bg-sand text-espresso"
        : dRev < 0
          ? "bg-red-soft text-red"
          : "bg-emerald-soft text-emerald";
    body = (
      <>
        <p
          className={`rounded-2xl p-3.5 text-sm font-semibold leading-relaxed ${tone}`}
        >
          {headline}
        </p>
        {hasPrev && d.prev_is_adjacent === false && (
          <p className="mt-2 text-xs text-muted">
            Bulan sebelum {curName} belum ada datanya, jadi dibandingkan dengan{" "}
            {bulanPanjang(prev.month)} (bulan terakhir yang punya data).
          </p>
        )}
        {(partial(cur) || partial(prev)) && (
          <p className="mt-2 text-xs text-muted">
            {partial(cur) &&
              `Data ${curName} baru tercatat sampai ${tgl(cur.last_date)}. `}
            {partial(prev) &&
              `Data ${prevName} baru tercatat sampai ${tgl(prev.last_date)}. `}
            Totalnya belum satu bulan penuh, jadi lihat juga kotak “Pemasukan
            per hari buka” agar adil.
          </p>
        )}
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {METRICS.map((m) => (
            <Tile
              key={m.key}
              m={m}
              cur={cur}
              prev={prev}
              curName={curName}
              prevName={prevName}
              hasPrev={hasPrev}
            />
          ))}
        </div>
      </>
    );
  }

  return (
    <Card
      className="mt-4"
      title="Bulan ini dibanding bulan lalu"
      subtitle="Cek cepat: apakah penjualan membaik atau menurun?"
      action={select}
    >
      <div className={res.loading && d ? "opacity-60" : ""}>{body}</div>
    </Card>
  );
}
