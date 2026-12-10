import Icon from "../Icon.jsx";
import PlaceholderBadge from "../PlaceholderBadge.jsx";

export function Toggle({ on, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-9 w-16 shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber ${on ? "bg-emerald" : "bg-black/20"}`}
    >
      <span
        className={`absolute top-1 size-7 rounded-full bg-white shadow transition-all ${on ? "left-8" : "left-1"}`}
      />
    </button>
  );
}

export function StatusCard({ active, onChange, invalid }) {
  return (
    <section
      className={`rounded-2xl border-2 bg-white p-4 shadow-card transition-colors ${
        invalid
          ? "border-red/50"
          : active
            ? "border-emerald/40"
            : "border-transparent"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[15px] font-bold text-espresso">
            Status Jualan
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wide ${
                active ? "bg-emerald-soft text-emerald" : "bg-sand text-muted"
              }`}
            >
              {active && (
                <Icon name="radio" size={12} className="animate-pulse" />
              )}
              {active ? "AKTIF" : "NONAKTIF"}
            </span>
          </div>
          <p className="mt-1 text-xs font-medium text-muted">
            {active
              ? "Gerobak tampil live di peta pelanggan"
              : "Gerobak disembunyikan dari peta pelanggan"}
          </p>
        </div>
        <Toggle on={active} onChange={onChange} label="Status jualan" />
      </div>
    </section>
  );
}

export function LocationCard({
  locations,
  locationId,
  onLocation,
  gps,
  onUpdateGps,
  invalid,
  isPlaceholder,
  locked = false,
  moving = false,
  roaming = false,
}) {
  const gpsText = {
    idle: "Koordinat belum diperbarui",
    loading: "Mencari sinyal GPS…",
    ok: `${locked ? "Live di peta" : "Koordinat diperbarui"}: ${gps.time}${gps.accuracy ? ` · ±${gps.accuracy} m` : ""}`,
    weak: `Sinyal GPS lemah${gps.accuracy ? ` (±${gps.accuracy} m)` : ""}, cari tempat terbuka`,
    blocked: "Pelacakan dimatikan admin",
    closed: "Lewat jam closing, lokasi tidak dibagikan",
    denied: "Izin lokasi ditolak",
    error: "GPS gagal, coba lagi",
  }[gps.state];
  const dot =
    gps.state === "ok"
      ? "bg-emerald"
      : gps.state === "weak"
        ? "bg-amber"
        : gps.state === "loading"
          ? "bg-amber animate-pulse"
          : gps.state === "idle"
            ? "bg-black/25"
            : "bg-red";

  return (
    <section className="rounded-2xl bg-white p-4 shadow-card">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-espresso">
          <span className="grid size-7 place-items-center rounded-lg bg-amber-soft text-amber-deep">
            <Icon name="pin" size={16} />
          </span>
          Lokasi Berjualan
        </div>
        <PlaceholderBadge
          show={isPlaceholder}
          endpoint="GET /api/v1/locations"
        />
      </div>

      <label className="block">
        <span className="mb-1.5 block text-xs font-semibold text-muted">
          Pilih lokasi berjualan
        </span>
        <span className="relative block">
          <select
            value={locationId}
            onChange={(e) => onLocation(e.target.value)}
            aria-invalid={invalid}
            disabled={locked || moving}
            className={`h-12 w-full appearance-none rounded-xl border-2 bg-cream pl-3.5 pr-10 text-sm font-semibold outline-none focus:border-amber disabled:opacity-70 ${
              invalid ? "border-red/50" : "border-line"
            } ${locationId ? "text-espresso" : "text-muted"}`}
          >
            <option value="" disabled={roaming}>— Pilih lokasi berjualan —</option>
            {locations.map((l) => (
              <option key={l.location_id} value={l.location_id}>
                {l.location_name}
              </option>
            ))}
          </select>
          <Icon
            name="chevronDown"
            size={16}
            className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted"
          />
        </span>
      </label>

      {roaming && !locked && (
        <p role="status" className="mt-2 text-xs text-muted">
          {moving ? "Menyimpan lokasi…" : "Mode keliling: transaksi berikutnya memakai lokasi yang dipilih."}
        </p>
      )}
      {locked && (
        <p className="mt-2 text-[11px] font-medium text-muted">
          Lokasi dikunci selama shift berjalan. Posisi GPS dikirim otomatis ke
          peta pelanggan; biarkan layar tetap menyala dan halaman ini terbuka.
          Selesaikan shift untuk pindah titik.
        </p>
      )}

      <button
        type="button"
        onClick={onUpdateGps}
        disabled={gps.state === "loading"}
        className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-amber/30 bg-amber-soft text-sm font-bold text-amber-deep transition active:scale-[.99] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-amber"
      >
        <Icon name="navigation" size={16} />{" "}
        {gps.state === "loading" ? "Mencari lokasi…" : "Update GPS Browser"}
      </button>
      <p className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-muted">
        <span className={`size-1.5 rounded-full ${dot}`} /> {gpsText}
      </p>
    </section>
  );
}

export function ShiftSummary({ cups, omzet, last, count }) {
  return (
    <section className="rounded-2xl bg-white p-4 shadow-card">
      <div className="text-sm font-bold text-espresso">
        Ringkasan Shift Saya
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <div className="rounded-xl bg-cream p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted">
            <Icon name="coffee" size={14} /> Terjual
          </div>
          <div className="mt-1 text-lg font-extrabold tabular-nums text-espresso">
            {cups} item
          </div>
        </div>
        <div className="min-w-0 rounded-xl bg-cream p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted">
            <Icon name="wallet" size={14} /> Omzet
          </div>
          <div className="mt-1 truncate text-lg font-extrabold tabular-nums text-espresso">
            {omzet}
          </div>
        </div>
      </div>
      <p className="mt-3 text-[11px] font-medium text-muted">
        {count > 0
          ? `${count} transaksi · terakhir ${last}`
          : "Belum ada transaksi di sesi ini"}
      </p>
    </section>
  );
}
