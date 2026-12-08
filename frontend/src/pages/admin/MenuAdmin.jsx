import { useState } from "react";
import Card from "../../components/Card.jsx";
import Kpi from "../../components/Kpi.jsx";
import FilterBar from "../../components/FilterBar.jsx";
import Switch from "../../components/Switch.jsx";
import { EmptyState } from "../../components/admin/bits.jsx";
import AddMenuForm from "../../components/admin/AddMenuForm.jsx";
import { HowToRead, Term } from "../../components/admin/Hint.jsx";
import Icon from "../../components/Icon.jsx";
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

function Row({ m, onSaved, fresh }) {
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
      className={`border-t border-line align-top ${fresh ? "bg-emerald-soft/60" : m.is_available ? "" : "bg-cream/70"}`}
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
            <p className="font-semibold text-espresso">
              {m.menu_name}
              {fresh && (
                <span className="ml-2 rounded-full bg-emerald px-2 py-0.5 align-middle text-[10px] font-bold text-white">
                  BARU
                </span>
              )}
            </p>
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
        <p className="mt-1 text-[11px] text-muted">Untung {persen(margin)}%</p>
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
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(null);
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
        title="Atur menu, jaga untung."
        subtitle="Ubah harga, tandai menu habis, atau tambah menu baru. Semua perubahan langsung terlihat di kasir staf dan halaman pelanggan."
        right={
          <div className="flex flex-wrap items-center gap-2">
            <Pill tone="warn">Modal (HPP) = perkiraan tim data</Pill>
            {!adding && (
              <button
                type="button"
                onClick={() => {
                  setAdded(null);
                  setAdding(true);
                }}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-gradient-amber px-4 py-2 text-sm font-bold text-white shadow-cta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber"
              >
                <Icon name="plus" size={16} /> Tambah menu
              </button>
            )}
          </div>
        }
      />
      <HowToRead id="menu">
        <p>
          <b>Harga jual</b> = harga yang dibayar pelanggan. <b>Modal (HPP)</b> =
          perkiraan biaya bahan dan gelas untuk satu porsi. <b>Untung</b> =
          harga jual dikurangi modal.
        </p>
        <p>
          Ubah angka lalu tekan <b>Simpan</b>. Saklar <b>Tersedia/Habis</b>{" "}
          langsung berlaku tanpa perlu Simpan. Transaksi lama tidak ikut
          berubah.
        </p>
        <p>
          Punya menu baru? Tekan tombol <b>Tambah menu</b> di kanan atas.
        </p>
      </HowToRead>
      {adding && (
        <AddMenuForm
          onCancel={() => setAdding(false)}
          onAdded={(m) => {
            setAdding(false);
            setAdded(m);
            setCat("semua");
            res.reload();
          }}
        />
      )}
      {added && (
        <p
          role="status"
          className="mt-4 flex items-center gap-2 rounded-2xl bg-emerald-soft p-3 text-sm font-semibold text-emerald"
        >
          <Icon name="checkCircle" size={18} />
          Menu “{added.menu_name}” berhasil ditambahkan dan sudah bisa dijual.
        </p>
      )}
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
          label={
            <Term hint="Dari setiap Rp 100 harga jual, sekian rupiah menjadi untung setelah dikurangi modal bahan. Dihitung rata-rata semua menu.">
              Untung rata-rata
            </Term>
          }
          value={`${persen(avgMargin.toFixed(1))}%`}
          hint="Harga jual dikurangi modal, rata-rata semua menu"
          hintClass="text-muted"
        />
        <Kpi
          accent
          icon="wallet"
          label="Menu paling menguntungkan"
          value={best?.menu_name ?? "—"}
          hint={best ? `Untung ${rupiah(best.profit_idr)} pada periode` : ""}
        />
      </div>
      <Card
        className="mt-4"
        title="Katalog menu"
        subtitle="Ubah harga atau modal lalu tekan Simpan. Transaksi lama tidak berubah."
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
                    "HARGA JUAL (Rp)",
                    "MODAL / HPP (Rp)",
                    "TERJUAL",
                    "SUMBANGAN PEMASUKAN",
                    "TERSEDIA?",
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
                    fresh={added?.menu_id === m.menu_id}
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
