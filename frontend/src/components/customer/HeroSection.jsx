import Icon from "../Icon.jsx";
import HeroDrinkShowcase from "./HeroDrinkShowcase.jsx";
import { OPERATIONAL_INFO } from "../../lib/customerData";
import { smoothScrollTo } from "../../lib/smoothScroll";
import { ringkas } from "../../lib/format";

function Fact({ icon, label, value }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/10 text-amber ring-1 ring-white/10">
        <Icon name={icon} size={17} />
      </span>
      <div className="min-w-0 leading-tight">
        <div className="text-[10.5px] font-semibold uppercase tracking-wider text-espresso-muted">
          {label}
        </div>
        <div className="text-[13px] font-bold text-cream">{value}</div>
      </div>
    </div>
  );
}

export default function HeroSection({
  activeCartCount,
  totalCartCount,
  menus = [],
}) {
  // Harga dari DB: kisaran per cup (botolan dikecualikan agar tidak melebar)
  const cups = menus.filter((x) => x.unit_type === "cup").map((x) => x.price);
  const minPrice = cups.length ? Math.min(...cups) : null;
  const maxPrice = cups.length ? Math.max(...cups) : null;
  const priceRange =
    minPrice === null
      ? "—"
      : `Rp ${ringkas(minPrice)} – Rp ${ringkas(maxPrice)}`;

  return (
    <section className="mx-auto max-w-[1120px] px-3 pt-3 xs:px-4 sm:px-6 sm:pt-4">
      <div className="bg-gradient-espresso relative isolate overflow-hidden rounded-[2rem] text-cream shadow-float">
        <div className="dots-light pointer-events-none absolute inset-0 -z-10 opacity-60" />
        <div className="pointer-events-none absolute -left-24 -top-24 -z-10 size-[420px] rounded-full bg-amber/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 right-0 -z-10 size-[420px] rounded-full bg-amber/25 blur-3xl" />

        <div className="grid items-center gap-6 p-6 sm:p-10 lg:grid-cols-[1.15fr_.85fr] lg:gap-10 lg:p-14">
          <div className="anim-rise">
            <span className="glass-dark inline-flex items-center gap-2 rounded-full py-1.5 pl-2.5 pr-3.5 text-xs font-bold text-cream">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald opacity-70" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald" />
              </span>
              {activeCartCount} gerobak sedang mangkal
            </span>

            <h1 className="mt-5 text-[2.5rem] leading-[1.04] tracking-tight sm:text-6xl">
              Setiap cup,
              <br />
              <span className="text-gradient-amber">cerita baru.</span>
            </h1>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-espresso-muted sm:text-base">
              Temukan gerobak Kopi Sewu terdekat di peta Batam, intip racikan
              hari ini, lalu mampir dan ngobrol langsung dengan barista kami.
            </p>

            <div className="mt-7 flex flex-wrap gap-2.5">
              <a
                href="#lokasi-gerobak"
                onClick={(e) => smoothScrollTo(e, "lokasi-gerobak")}
                className="bg-gradient-amber group inline-flex h-12 items-center gap-2 rounded-full pl-6 pr-5 text-[15px] font-bold text-white shadow-cta transition active:scale-[.97] focus-visible:outline-2 focus-visible:outline-amber"
              >
                Cari Gerobak Terdekat
                <Icon
                  name="arrowRight"
                  size={17}
                  className="transition-transform group-hover:translate-x-1"
                />
              </a>
              <a
                href="#katalog-menu"
                onClick={(e) => smoothScrollTo(e, "katalog-menu")}
                className="glass-dark inline-flex h-12 items-center rounded-full px-6 text-[15px] font-semibold text-cream transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-amber"
              >
                Lihat Menu
              </a>
            </div>

            <div className="mt-8 flex flex-wrap gap-x-7 gap-y-4 border-t border-white/10 pt-6">
              <Fact
                icon="clock"
                label="Jam buka"
                value={OPERATIONAL_INFO.hours}
              />
              <Fact icon="receipt" label="Harga" value={priceRange} />
              <Fact
                icon="wallet"
                label="Bayar"
                value={OPERATIONAL_INFO.paymentMethods}
              />
            </div>
          </div>

          <div className="relative mx-auto mt-2 w-full max-w-[340px] lg:mt-0 lg:max-w-[380px]">
            <div className="absolute inset-6 rounded-full bg-gradient-amber opacity-30 blur-2xl" />
            <HeroDrinkShowcase menus={menus} />

            <div className="anim-float-slow absolute left-0 top-2 flex items-center gap-2 rounded-2xl bg-espresso/95 py-1.5 pl-1.5 pr-3 shadow-float ring-1 ring-white/15 lg:-left-3 lg:top-6 lg:gap-2.5 lg:py-2 lg:pl-2 lg:pr-3.5">
              <span className="grid size-9 place-items-center rounded-xl bg-emerald-soft text-emerald">
                <Icon name="pin" size={17} />
              </span>
              <div className="leading-tight">
                <div className="text-[10.5px] font-semibold text-espresso-muted">
                  Status armada
                </div>
                <div className="text-[13px] font-extrabold">
                  {activeCartCount} dari {totalCartCount} aktif
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
