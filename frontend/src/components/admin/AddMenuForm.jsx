import { useState } from "react";
import Card from "../Card.jsx";
import Icon from "../Icon.jsx";
import { SegTabs, btnGhost } from "../ui.jsx";
import { api } from "../../lib/api.js";
import { EP } from "../../lib/endpoints.js";
import { persen, rupiah } from "../../lib/format.js";

const input =
  "w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm text-espresso placeholder:text-muted/70 focus-visible:outline-2 focus-visible:outline-amber";
const CATS = [
  ["Kopi", "Kopi"],
  ["Non Kopi", "Non Kopi"],
  ["Botolan", "Botolan"],
];
const btnPrimary =
  "inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-gradient-amber px-4 py-2 text-sm font-bold text-white shadow-cta transition-opacity disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber";

function Field({ id, label, help, children }) {
  return (
    <div>
      <label htmlFor={id} className="text-xs font-semibold text-espresso">
        {label}
      </label>
      <div className="mt-1">{children}</div>
      {help && (
        <p className="mt-1 text-[11px] leading-snug text-muted">{help}</p>
      )}
    </div>
  );
}

const digits = (v) => v.replace(/\D/g, "");

/** Form tambah menu baru. Tersimpan ke tabel `menu` (POST /admin/menu) dan otomatis muncul di portal staf & halaman pelanggan. */
export default function AddMenuForm({ onAdded, onCancel }) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Kopi");
  const [price, setPrice] = useState("");
  const [hpp, setHpp] = useState("");
  const [photo, setPhoto] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const unit = category === "Botolan" ? "botol" : "cup";
  const p = Number(price);
  const h = Number(hpp);
  const priceOk = p >= 1000;
  const hppTooHigh = priceOk && hpp !== "" && h > p;
  const valid =
    name.trim().length >= 2 &&
    priceOk &&
    hpp !== "" &&
    !hppTooHigh &&
    (!photo.trim() || /^https:\/\//.test(photo.trim()));
  const profit = p - h;
  const margin = p > 0 ? Math.round((profit / p) * 1000) / 10 : 0;

  const submit = async (e) => {
    e.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    setErr("");
    try {
      const r = await api(EP.adminMenu, {
        method: "POST",
        body: JSON.stringify({
          menu_name: name.trim(),
          category,
          price: p,
          hpp_asumsi: h,
          image_url: photo.trim(),
        }),
      });
      onAdded(r.menu);
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card
      className="mt-4 ring-2 ring-amber/30"
      title="Tambah menu baru"
      subtitle={`Menu baru langsung muncul di kasir staf dan halaman pelanggan. Dijual per ${unit}.`}
      action={
        <button type="button" className={btnGhost} onClick={onCancel}>
          <Icon name="x" size={14} /> Batal
        </button>
      }
    >
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field
            id="mn-name"
            label="Nama menu"
            help="Tulis seperti yang pelanggan lihat di daftar menu."
          >
            <input
              id="mn-name"
              className={input}
              value={name}
              maxLength={60}
              placeholder="Contoh: Es Kopi Aren"
              autoComplete="off"
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <p className="text-xs font-semibold text-espresso">Jenis menu</p>
          <div className="mt-1">
            <SegTabs
              value={category}
              onChange={setCategory}
              options={CATS}
              label="Jenis menu"
            />
          </div>
        </div>
        <Field
          id="mn-price"
          label="Harga jual (Rp)"
          help="Harga yang dibayar pelanggan."
        >
          <input
            id="mn-price"
            className={input}
            inputMode="numeric"
            placeholder="18000"
            value={price}
            onChange={(e) => setPrice(digits(e.target.value))}
          />
        </Field>
        <Field
          id="mn-hpp"
          label={`Modal bahan per ${unit} / HPP (Rp)`}
          help="Perkiraan biaya bahan dan gelas untuk satu porsi. Belum tahu pastinya? Isi perkiraan dulu, bisa diubah nanti."
        >
          <input
            id="mn-hpp"
            className={input}
            inputMode="numeric"
            placeholder="8000"
            value={hpp}
            onChange={(e) => setHpp(digits(e.target.value))}
          />
        </Field>
        <div className="sm:col-span-2">
          <Field
            id="mn-photo"
            label="Link foto (boleh dikosongkan)"
            help="Tempel link Google Drive foto menu. Pastikan aksesnya “Siapa saja yang memiliki link”."
          >
            <input
              id="mn-photo"
              className={input}
              type="url"
              inputMode="url"
              placeholder="https://drive.google.com/file/d/…"
              value={photo}
              onChange={(e) => setPhoto(e.target.value)}
            />
          </Field>
        </div>

        <div className="sm:col-span-2" aria-live="polite">
          {hppTooHigh ? (
            <p className="rounded-xl bg-red-soft p-3 text-sm font-semibold text-red">
              Modal lebih besar dari harga jual, menu ini akan rugi. Periksa
              lagi angkanya.
            </p>
          ) : priceOk && hpp !== "" ? (
            <p className="rounded-xl bg-emerald-soft p-3 text-sm font-semibold text-emerald">
              Untung per {unit}: {rupiah(profit)} ({persen(margin)}% dari harga
              jual)
            </p>
          ) : (
            <p className="rounded-xl bg-sand p-3 text-sm text-muted">
              Isi harga dan modal, perkiraan untung per {unit} akan muncul di
              sini.
            </p>
          )}
        </div>

        {err && (
          <p
            role="alert"
            className="rounded-xl bg-red-soft p-3 text-sm text-red sm:col-span-2"
          >
            {err}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
          <button
            type="submit"
            className={btnPrimary}
            disabled={!valid || busy}
          >
            <Icon name="plus" size={16} />
            {busy ? "Menyimpan…" : "Simpan menu"}
          </button>
          <button type="button" className={btnGhost} onClick={onCancel}>
            Batal
          </button>
        </div>
      </form>
    </Card>
  );
}
