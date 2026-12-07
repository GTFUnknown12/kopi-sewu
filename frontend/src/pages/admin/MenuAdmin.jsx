import { useState } from "react";
import Card from "../../components/Card.jsx";
import Kpi from "../../components/Kpi.jsx";
import FilterBar from "../../components/FilterBar.jsx";
import Switch from "../../components/Switch.jsx";
import { EmptyState } from "../../components/admin/bits.jsx";
import {
  LoadState,
  PageHeader,
  Pill,
  SegTabs,
  btnGhost,
} from "../../components/ui.jsx";
import { api } from "../../lib/api.js";
import { useApi } from "../../lib/useApi.js";
import { useFilters } from "../../lib/filters.jsx";
import { EP } from "../../lib/endpoints.js";
import { num, persen, rupiah } from "../../lib/format.js";

const fld =
  "w-28 rounded-lg border border-line bg-white px-2 py-1.5 text-right text-sm tabular-nums text-espresso focus-visible:outline-2 focus-visible:outline-amber";
const CATS = [
  ["semua", "Semua"],
  ["Kopi", "Kopi"],
  ["Non Kopi", "Non Kopi"],
  ["Botolan", "Botolan"],
];

function Row({ m, onSaved }) {
  const [price, setPrice] = useState(String(m.price));
  const [hpp, setHpp] = useState(String(m.hpp_asumsi));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const dirty = Number(price) !== m.price || Number(hpp) !== m.hpp_asumsi;
  const margin =
    Number(price) > 0
      ? Math.round(((Number(price) - Number(hpp)) / Number(price)) * 1000) / 10
      : 0;

  const patch = async (body) => {
    setBusy(true);
    setErr("");
    try {
      await api(EP.adminMenuItem(m.menu_id), {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      onSaved();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <tr
      className={`border-t border-line align-top ${m.is_available ? "" : "bg-cream/70"}`}
    >
      <td className="px-3 py-3">
        <div className="flex items-center gap-3">
          {m.image_url ? (
            <img
              src={m.image_url}
              alt=""
              loading="lazy"
              className="size-11 rounded-xl bg-sand object-cover"
              onError={(e) => (e.currentTarget.style.display = "none")}
            />
          ) : (
            <span className="size-11 rounded-xl bg-sand" />
          )}
          <div className="min-w-0">
            <p className="font-semibold text-espresso">{m.menu_name}</p>
            <p className="text-[11px] text-muted">
              {m.menu_id} · {m.category} · {m.unit_type}
            </p>
          </div>
        </div>
      </td>
      <td className="px-3 py-3 text-right">
        <input
          className={fld}
          inputMode="numeric"
          aria-label={`Harga ${m.menu_name}`}
          value={price}
          onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))}
        />
      </td>
      <td className="px-3 py-3 text-right">
        <input
          className={fld}
          inputMode="numeric"
          aria-label={`HPP ${m.menu_name}`}
          value={hpp}
          onChange={(e) => setHpp(e.target.value.replace(/\D/g, ""))}
        />
        <p className="mt-1 text-[11px] text-muted">Margin {persen(margin)}%</p>
      </td>
      <td className="px-3 py-3 text-right tabular-nums">
        {num(m.qty_sold)}
        <p className="text-[11px] text-muted">{rupiah(m.revenue_idr)}</p>
      </td>
      <td className="px-3 py-3 text-right tabular-nums">
        {persen(m.revenue_share_pct)}%
      </td>
      <td className="px-3 py-3">
        <div className="flex items-center justify-end gap-2">
          <span
            className={`text-xs ${m.is_available ? "text-emerald" : "text-muted"}`}
          >
            {m.is_available ? "Tersedia" : "Habis"}
          </span>
          <Switch
            on={m.is_available}
            onChange={(v) => !busy && patch({ is_available: v })}
            label={`Ketersediaan ${m.menu_name}`}
          />
        </div>
      </td>
      <td className="px-3 py-3 text-right">
        <button
          className={btnGhost}
          disabled={!dirty || busy}
          onClick={() =>
            patch({ price: Number(price), hpp_asumsi: Number(hpp) })
          }
        >
          {busy ? "…" : "Simpan"}
        </button>
        {err && (
          <p role="alert" className="mt-1 max-w-40 text-[11px] text-red">
            {err}
          </p>
        )}
      </td>
    </tr>
  );
}

export default function MenuAdmin() {
  const f = useFilters();
  const res = useApi(f.ready ? `${EP.adminMenu}?${f.qs()}` : null);
  const [cat, setCat] = useState("semua");
  if (res.error) return <LoadState error={res.error} />;
  if (!res.data) return <LoadState />;
  const all = res.data.menu;
  const rows = all.filter((m) => cat === "semua" || m.category === cat);
  const avail = all.filter((m) => m.is_available).length;
  const best = [...all].sort((a, b) => b.profit_idr - a.profit_idr)[0];
  const avgMargin =
    all.reduce((a, m) => a + m.margin_pct, 0) / (all.length || 1);

  return (
    <div className="mx-auto max-w-[1100px]">
      <PageHeader
        eyebrow="OPERASIONAL / MENU"
        title="Atur menu, jaga margin."
        subtitle="Harga, HPP, dan ketersediaan tersimpan ke database dan langsung dipakai portal staf serta halaman pelanggan"
        right={<Pill tone="warn">HPP = asumsi tim DS</Pill>}
      />
      <FilterBar noCart />
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Kpi
          icon="coffee"
          label="Menu tersedia"
          value={`${avail}/${all.length}`}
          hint={
            avail < all.length
              ? `${all.length - avail} ditandai habis`
              : "Semua menu tersedia"
          }
          hintClass="text-muted"
        />
        <Kpi
          icon="trendingUp"
          label="Margin rata-rata"
          value={`${persen(avgMargin.toFixed(1))}%`}
          hint="Rata-rata harga − HPP per menu"
          hintClass="text-muted"
        />
        <Kpi
          accent
          icon="wallet"
          label="Penyumbang laba terbesar"
          value={best?.menu_name ?? "—"}
          hint={best ? `Laba ${rupiah(best.profit_idr)} pada periode` : ""}
        />
      </div>
      <Card
        className="mt-4"
        title="Katalog menu"
        subtitle="Ubah harga atau HPP lalu klik Simpan. Transaksi lama tidak berubah (harga tercatat saat transaksi)."
        action={
          <SegTabs
            value={cat}
            onChange={setCat}
            options={CATS}
            label="Kategori"
          />
        }
      >
        {!rows.length ? (
          <EmptyState>Tidak ada menu pada kategori ini.</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-sm">
              <thead>
                <tr className="bg-cream text-[11px] tracking-wider text-muted">
                  <th className="px-3 py-2 text-left font-semibold">MENU</th>
                  {[
                    "HARGA (Rp)",
                    "HPP (Rp)",
                    "TERJUAL",
                    "KONTRIBUSI",
                    "KETERSEDIAAN",
                    "",
                  ].map((h) => (
                    <th key={h} className="px-3 py-2 text-right font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((m) => (
                  <Row
                    key={`${m.menu_id}-${m.price}-${m.hpp_asumsi}`}
                    m={m}
                    onSaved={res.reload}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
