import Icon from "./Icon.jsx";

const TONES = {
  ok: "bg-emerald-soft text-emerald",
  warn: "bg-amber-soft text-amber-deep",
  bad: "bg-red-soft text-red",
  muted: "bg-sand text-muted",
  dark: "bg-espresso text-cream",
};

export function Pill({ tone = "muted", children, className = "" }) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function PageHeader({ eyebrow, title, subtitle, right }) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-[11px] font-bold tracking-widest text-muted">
            {eyebrow}
          </p>
        )}
        <h1 className="mt-1 text-[1.65rem] leading-tight text-espresso sm:text-4xl">
          {title}
        </h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {right}
    </header>
  );
}

/** Pesan seragam untuk memuat / gagal memuat. */
export function LoadState({ error }) {
  if (error)
    return (
      <p
        role="alert"
        className="m-2 flex items-start gap-2 rounded-2xl bg-red-soft p-4 text-sm text-red"
      >
        <Icon name="alert" size={18} className="mt-0.5" />
        <span>Gagal memuat data: {error}. Pastikan backend berjalan.</span>
      </p>
    );
  return (
    <div className="space-y-3 p-2" aria-busy="true" aria-label="Memuat data">
      <div className="h-8 w-2/3 animate-pulse rounded-xl bg-black/5" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-2xl bg-black/5" />
        ))}
      </div>
      <div className="h-56 animate-pulse rounded-2xl bg-black/5" />
    </div>
  );
}

/** Tooltip chart bergaya espresso. `format(value, label)` mengembalikan teks. */
export function ChartTip({ active, payload, label, format }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg bg-espresso px-2.5 py-1.5 text-[11px] font-semibold text-cream shadow-float">
      {format
        ? format(payload[0].value, label)
        : `${label} · ${payload[0].value}`}
    </div>
  );
}

export const SegTabs = ({ value, onChange, options, label, className = "" }) => (
  <div
    className={`flex rounded-xl bg-sand p-1 text-xs font-semibold ${className}`}
    role="group"
    aria-label={label}
  >
    {options.map(([k, text]) => (
      <button
        key={k}
        type="button"
        onClick={() => onChange(k)}
        aria-pressed={value === k}
        className={`min-h-9 rounded-lg px-3 py-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-amber ${value === k ? "bg-white text-espresso shadow-card" : "text-muted"}`}
      >
        {text}
      </button>
    ))}
  </div>
);

export const btnGhost =
  "inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-line bg-white px-3 py-2 text-xs font-semibold text-espresso transition-colors hover:bg-sand disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-amber";
