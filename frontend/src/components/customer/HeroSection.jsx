import Icon from "../Icon.jsx";
import HeroDrinkShowcase from "./HeroDrinkShowcase.jsx";
import { OPERATIONAL_INFO } from "../../lib/customerData";
import { smoothScrollTo } from "../../lib/smoothScroll";
import { ringkas } from "../../lib/format";

function Fact({ icon, label, value }) {
  return (
    <div className="flex min-w-0 items-center gap-3 py-3 sm:px-4 sm:py-4 lg:gap-2.5 lg:p-0">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10 text-amber ring-1 ring-white/10 lg:size-9">
        <Icon name={icon} size={18} />
      </span>
      <div className="min-w-0 leading-tight">
        <div className="text-xs font-medium text-espresso-muted">{label}</div>
        <div className="text-[14px] font-bold text-cream lg:whitespace-nowrap lg:text-[13px]">
          {value}
        </div>
      </div>
    </div>
  );
}

function StatusPill({ active, total, loading }) {
  const open = active > 0;
  const text =
    loading && total === 0
      ? "Memeriksa gerobak…"
      : open
        ? `${active} dari ${total} gerobak buka sekarang`
        : "Belum ada gerobak yang buka";
  return (
    <span className="glass-dark inline-flex items-center gap-2 rounded-full py-1.5 pl-2.5 pr-3.5 text-xs font-bold text-cream">
      <span className="relative flex size-2">
        {open && (
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald opacity-70" />
        )}
        <span
          className={`relative inline-flex size-2 rounded-full ${open ? "bg-emerald" : "bg-espresso-muted/60"}`}
        />
      </span>
      {text}
    </span>
  );
}

export default function HeroSection({
  activeCartCount,
  totalCartCount,
  cartsLoading = false,
  menus = [],
  locStatus = "idle",
  onLocate,
  onSelectMenu,
}) {
  // Harga dari DB: kisaran per cup (botolan dikecualikan agar tidak melebar)
  const cups = menus.filter((x) => x.unit_type === "cup").map((x) => x.price);
  const priceRange = cups.length
    ? `Rp ${ringkas(Math.min(...cups))} – Rp ${ringkas(Math.max(...cups))}`
    : "—";
  const locating = locStatus === "locating";

  return (
    <section className="mx-auto max-w-[1120px] px-3 pt-3 xs:px-4 sm:px-6 sm:pt-4">
      <div className="bg-gradient-espresso relative isolate overflow-hidden rounded-[2rem] text-cream shadow-float">
        <div className="dots-light pointer-events-none absolute inset-0 -z-10 opacity-60" />
        <div className="pointer-events-none absolute -left-24 -top-24 -z-10 size-[420px] rounded-full bg-amber/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 right-0 -z-10 size-[420px] rounded-full bg-amber/25 blur-3xl" />

        <div className="grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-8 p-5 xs:p-6 sm:p-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,.9fr)] lg:p-14">
          <div className="anim-rise min-w-0 lg:self-end">
            <StatusPill
              active={activeCartCount}
              total={totalCartCount}
              loading={cartsLoading}
            />

            <h1 className="mt-5 text-[2.5rem] leading-[1.04] tracking-tight sm:text-6xl">
              Setiap cup,
              <br />
              <span className="text-gradient-amber">cerita baru.</span>
            </h1>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-espresso-muted sm:text-base">
              Lihat gerobak mana yang buka sekarang, pilih racikanmu, lalu
              mampir ke barista terdekat.
            </p>

            <div className="mt-7 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={onLocate}
                disabled={locating}
                className="bg-gradient-amber group inline-flex h-12 items-center gap-2.5 rounded-full pl-5 pr-6 text-[15px] font-bold text-white shadow-cta transition active:scale-[.97] disabled:opacity-80 focus-visible:outline-2 focus-visible:outline-amber"
              >
                {locating ? (
                  <span className="size-[18px] animate-spin rounded-full border-2 border-white/30 border-t-white" />
                ) : (
                  <Icon name="navigation" size={18} />
                )}
                {locating ? "Mencari lokasimu…" : "Cari gerobak terdekat"}
              </button>
              <a
                href="#katalog-menu"
                onClick={(e) => smoothScrollTo(e, "katalog-menu")}
                className="glass-dark inline-flex h-12 items-center rounded-full px-6 text-[15px] font-semibold text-cream transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-amber"
              >
                Lihat menu
              </a>
            </div>
          </div>

          {/* Di HP urutannya: teks → gambar → info; di desktop gambar di kanan, info di bawah teks */}
          <div className="relative min-w-0 px-1 sm:px-0 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
            <div className="pointer-events-none absolute inset-6 rounded-[2rem] bg-gradient-amber opacity-30 blur-2xl" />
            <HeroDrinkShowcase menus={menus} onSelectMenu={onSelectMenu} />
          </div>

          <div className="grid min-w-0 grid-cols-1 divide-y divide-white/10 rounded-2xl bg-white/[.06] px-4 ring-1 ring-white/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-0 lg:col-start-1 lg:row-start-2 lg:flex lg:flex-wrap lg:gap-x-7 lg:gap-y-4 lg:divide-x-0 lg:self-start lg:rounded-none lg:bg-transparent lg:px-0 lg:ring-0 lg:border-t lg:border-white/10 lg:pt-6">
            <Fact
              icon="clock"
              label="Jam buka"
              value={OPERATIONAL_INFO.hours}
            />
            <Fact icon="receipt" label="Harga per cup" value={priceRange} />
            <Fact
              icon="wallet"
              label="Bayar"
              value={OPERATIONAL_INFO.paymentMethods}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
