import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import BrandMark from "../BrandMark.jsx";
import Icon from "../Icon.jsx";
import { smoothScrollTo } from "../../lib/smoothScroll";

const NAV_ITEMS = [
  { id: "lokasi-gerobak", label: "Lokasi" },
  { id: "katalog-menu", label: "Menu" },
  { id: "cara-jajan", label: "Cara Jajan" },
];

export default function CustomerNavbar({ activeCartCount, totalCartCount }) {
  const [activeSection, setActiveSection] = useState("");
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12);
      const pos = window.scrollY + 140;
      for (const item of NAV_ITEMS) {
        const el = document.getElementById(item.id);
        if (el && pos >= el.offsetTop && pos < el.offsetTop + el.offsetHeight) {
          setActiveSection(item.id);
          return;
        }
      }
      setActiveSection("");
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const toTop = (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
    window.history.pushState(null, "", window.location.pathname);
  };

  return (
    <header className="pt-safe sticky top-0 z-40 px-3 pt-3 xs:px-4 sm:px-6">
      <div
        className={`glass mx-auto flex h-14 max-w-[1120px] items-center justify-between gap-2 rounded-full pl-3 pr-2 transition-shadow duration-300 sm:h-16 sm:pl-4 ${
          scrolled ? "shadow-float" : "shadow-card"
        }`}
      >
        <a
          href="#"
          onClick={toTop}
          className="flex min-w-0 items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-amber"
        >
          <BrandMark size={34} className="rounded-[10px]" />
          <span className="truncate font-display text-[17px] font-bold tracking-tight text-espresso">
            Kopi Sewu
          </span>
        </a>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => {
            const on = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => smoothScrollTo(e, item.id)}
                className={`rounded-full px-4 py-2 text-[13px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-amber ${
                  on
                    ? "bg-espresso text-cream"
                    : "text-muted hover:bg-sand hover:text-espresso"
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5">
          <a
            href="#lokasi-gerobak"
            onClick={(e) => smoothScrollTo(e, "lokasi-gerobak")}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-emerald-soft px-3 text-[11px] font-bold text-emerald focus-visible:outline-2 focus-visible:outline-amber"
          >
            <span className="size-1.5 animate-pulse rounded-full bg-emerald" />
            {activeCartCount}/{totalCartCount}
            <span className="hidden xs:inline">Aktif</span>
          </a>
          <Link
            to="/login"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-espresso px-3.5 text-[13px] font-bold text-cream transition-colors hover:bg-espresso-raised focus-visible:outline-2 focus-visible:outline-amber"
          >
            <Icon name="login" size={16} className="text-amber" />
            <span className="hidden sm:inline">Portal Staf</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
