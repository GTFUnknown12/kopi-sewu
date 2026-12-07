import Icon from "../Icon.jsx";
import MenuImage from "./MenuImage.jsx";
import { CATEGORIES } from "../../lib/staffData.js";
import { rupiah } from "../../lib/format.js";

export function ModeTabs({ mode, onMode }) {
  const tabs = [
    ["satuan", "Kasir Cepat"],
    ["batch", "Rekap Batch"],
  ];
  return (
    <div
      role="tablist"
      className="grid grid-cols-2 gap-1 rounded-xl bg-sand p-1"
    >
      {tabs.map(([v, label]) => (
        <button
          key={v}
          role="tab"
          type="button"
          aria-selected={mode === v}
          onClick={() => onMode(v)}
          className={`h-11 rounded-lg text-sm font-bold transition-all focus-visible:outline-2 focus-visible:outline-amber ${
            mode === v ? "bg-espresso text-cream shadow-card" : "text-muted"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function CategoryChips({ value, onChange }) {
  return (
    <div
      className="no-scrollbar -mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1"
      role="tablist"
      aria-label="Kategori menu"
    >
      {CATEGORIES.map((c) => (
        <button
          key={c}
          role="tab"
          type="button"
          aria-selected={value === c}
          onClick={() => onChange(c)}
          className={`h-10 shrink-0 rounded-full border-2 px-4 text-[13px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-amber ${
            value === c
              ? "border-espresso bg-espresso text-cream"
              : "border-line bg-white text-muted"
          }`}
        >
          {c}
        </button>
      ))}
    </div>
  );
}

function Stepper({ name, n, onStep }) {
  return (
    <div className="mt-2 flex items-center justify-between rounded-xl bg-white p-1 shadow-card">
      <button
        type="button"
        aria-label={`Kurangi ${name}`}
        onClick={() => onStep(-1)}
        disabled={n === 0}
        className="grid size-11 place-items-center rounded-lg bg-sand text-espresso transition active:scale-95 disabled:opacity-40"
      >
        <Icon name="minus" size={20} strokeWidth={2.4} />
      </button>
      <span
        className="min-w-8 text-center text-lg font-extrabold tabular-nums text-espresso"
        aria-live="polite"
      >
        {n}
      </span>
      <button
        type="button"
        aria-label={`Tambah ${name}`}
        onClick={() => onStep(1)}
        className="grid size-11 place-items-center rounded-lg bg-amber text-white transition active:scale-95"
      >
        <Icon name="plus" size={20} strokeWidth={2.4} />
      </button>
    </div>
  );
}

export function MenuGrid({ items, qty, onStep }) {
  if (!items.length)
    return (
      <p className="mt-4 rounded-xl bg-cream p-4 text-center text-sm text-muted">
        Tidak ada menu di kategori ini.
      </p>
    );
  return (
    <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 xl:grid-cols-4">
      {items.map((m) => {
        const n = qty[m.menu_id] ?? 0;
        const off = m.is_available === false;
        return (
          <div
            key={m.menu_id}
            className={`flex flex-col rounded-2xl border-2 p-2 transition-colors xs:p-2.5 ${
              n > 0 ? "border-amber bg-amber-soft" : "border-line bg-cream"
            } ${off ? "opacity-50" : ""}`}
          >
            <button
              type="button"
              disabled={off}
              onClick={() => onStep(m.menu_id, 1)}
              aria-label={`Tambah ${m.menu_name}`}
              className="relative block overflow-hidden rounded-xl text-left active:scale-[.98]"
            >
              <MenuImage
                name={m.menu_name}
                category={m.category}
                src={m.image_url}
              />
              {n > 0 && (
                <span className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-full bg-amber text-sm font-extrabold text-white shadow">
                  {n}
                </span>
              )}
              {off && (
                <span className="absolute inset-0 grid place-items-center bg-espresso/55 text-xs font-bold text-white">
                  Habis
                </span>
              )}
            </button>
            <div className="mt-2 min-h-[2.6rem] px-0.5">
              <div className="line-clamp-2 text-[13px] font-bold leading-tight text-espresso">
                {m.menu_name}
              </div>
              <div className="mt-0.5 text-[13px] font-bold text-amber-deep">
                {rupiah(m.price)}
                <span className="font-medium text-muted"> /{m.unit_type}</span>
              </div>
            </div>
            <Stepper
              name={m.menu_name}
              n={n}
              onStep={(d) => onStep(m.menu_id, d)}
            />
          </div>
        );
      })}
    </div>
  );
}

export function PaymentPicker({ value, onChange }) {
  const opts = [
    ["Tunai", "banknote"],
    ["QRIS", "qr"],
  ];
  return (
    <div className="mt-4">
      <div className="mb-1.5 px-0.5 text-xs font-semibold text-muted">
        Metode Pembayaran <span className="font-medium">(catat manual)</span>
      </div>
      <div role="radiogroup" className="grid grid-cols-2 gap-2">
        {opts.map(([v, icon]) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={value === v}
            onClick={() => onChange(v)}
            className={`flex h-12 items-center justify-center gap-2 rounded-full border-2 text-sm font-bold transition-all focus-visible:outline-2 focus-visible:outline-amber ${
              value === v
                ? "border-espresso bg-espresso text-cream"
                : "border-line bg-white text-muted"
            }`}
          >
            {value === v ? (
              <Icon
                name="check"
                size={16}
                className="text-amber"
                strokeWidth={2.6}
              />
            ) : (
              <Icon name={icon} size={16} />
            )}
            {v}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Rekap Batch: satu baris per menu, isi jumlah (cup/botol) yang terjual. */
export function BatchList({ items, qty, onSet }) {
  return (
    <div className="mt-3">
      <p className="rounded-xl bg-amber-soft px-3 py-2.5 text-xs font-medium text-amber-deep">
        Untuk rekap penjualan offline atau transaksi yang terlewat saat sinyal
        hilang. Isi jumlah per menu.
      </p>
      <ul className="mt-3 space-y-2">
        {items.map((m) => {
          const n = qty[m.menu_id] ?? 0;
          return (
            <li
              key={m.menu_id}
              className={`flex items-center gap-3 rounded-2xl border-2 p-2 transition-colors ${
                n > 0 ? "border-amber bg-amber-soft" : "border-line bg-cream"
              }`}
            >
              <MenuImage
                name={m.menu_name}
                category={m.category}
                src={m.image_url}
                className="!aspect-square !w-14 shrink-0 rounded-xl xs:!w-16"
              />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-bold text-espresso">
                  {m.menu_name}
                </div>
                <div className="text-xs font-medium text-muted">
                  {rupiah(m.price)} / {m.unit_type}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  aria-label={`Kurangi ${m.menu_name}`}
                  disabled={n === 0}
                  onClick={() => onSet(m.menu_id, n - 1)}
                  className="grid size-10 place-items-center rounded-lg bg-sand text-espresso active:scale-95 disabled:opacity-40"
                >
                  <Icon name="minus" size={18} strokeWidth={2.4} />
                </button>
                <input
                  inputMode="numeric"
                  pattern="[0-9]*"
                  aria-label={`Jumlah ${m.menu_name}`}
                  value={n === 0 ? "" : n}
                  placeholder="0"
                  onFocus={(e) => e.target.select()}
                  onChange={(e) =>
                    onSet(
                      m.menu_id,
                      Number(e.target.value.replace(/\D/g, "").slice(0, 3)),
                    )
                  }
                  className="h-10 w-12 rounded-lg border-2 border-line bg-white text-center text-base font-extrabold tabular-nums text-espresso outline-none focus:border-amber xs:w-14"
                />
                <button
                  type="button"
                  aria-label={`Tambah ${m.menu_name}`}
                  onClick={() => onSet(m.menu_id, n + 1)}
                  className="grid size-10 place-items-center rounded-lg bg-amber text-white active:scale-95"
                >
                  <Icon name="plus" size={18} strokeWidth={2.4} />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
