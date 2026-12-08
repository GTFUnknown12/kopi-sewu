import { useState } from "react";
import {
  Navigate,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import BrandMark from "../components/BrandMark.jsx";
import Icon from "../components/Icon.jsx";
import { useAuth } from "../lib/auth.jsx";
import { FilterProvider } from "../lib/filters.jsx";

const NAV = [
  { to: "/admin", label: "Ringkasan", end: true, icon: "grid" },
  { to: "/admin/gerobak", label: "Gerobak & Staf", icon: "truck" },
  { to: "/admin/menu", label: "Menu", icon: "coffee" },
  { to: "/admin/transaksi", label: "Transaksi", icon: "receipt" },
  { to: "/admin/laporan", label: "Laporan", icon: "fileText" },
  // Hanya saat `npm run dev`: cek endpoint mana yang sudah live / masih placeholder.
  ...(import.meta.env.DEV
    ? [{ to: "/admin/integrasi", label: "Status Integrasi", icon: "plug" }]
    : []),
];

function NavItems({ onPick }) {
  return NAV.map((n) => (
    <NavLink
      key={n.to}
      to={n.to}
      end={n.end}
      onClick={onPick}
      className={({ isActive }) =>
        `relative flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-amber ${
          isActive
            ? "bg-espresso-raised text-cream"
            : "text-cream/70 hover:bg-white/5 hover:text-cream"
        }`
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span className="absolute -left-4 top-2.5 hidden h-6 w-1 rounded-r-full bg-amber lg:block" />
          )}
          <Icon
            name={n.icon}
            size={18}
            className={isActive ? "text-amber" : ""}
          />
          {n.label}
        </>
      )}
    </NavLink>
  ));
}

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  if (!user) return <Navigate to="/" replace />;
  if (user.role !== "admin") return <Navigate to="/staf" replace />;

  const out = () => {
    logout();
    nav("/");
  };
  const initials = (user.full_name || "A")
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-dvh bg-cream lg:flex">
      {/* Desktop: sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-[232px] shrink-0 flex-col bg-dark px-4 py-5 text-cream lg:flex">
        <div className="flex items-center gap-2.5 px-2">
          <BrandMark
            size={38}
            className="rounded-[11px] ring-1 ring-espresso-line"
          />
          <div className="leading-tight">
            <p className="font-display text-xl">Kopi Sewu</p>
            <p className="text-[11px] font-bold tracking-[0.18em] text-amber">
              ADMIN
            </p>
          </div>
        </div>
        <p className="mb-2 mt-8 px-2 text-[10px] font-bold tracking-[0.18em] text-cream/50">
          RUANG KERJA
        </p>
        <nav className="space-y-1" aria-label="Menu utama">
          <NavItems />
        </nav>
        <div className="mt-auto">
          <div className="mb-4 rounded-2xl border border-espresso-line bg-espresso-raised p-4">
            <p className="font-display text-lg leading-snug">
              Setiap cup, cerita baru.
            </p>
            <p className="mt-1 text-[11px] text-cream/60">
              Semangat melayani Batam.
            </p>
          </div>
          <div className="flex items-center gap-3 border-t border-white/10 pt-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-amber-soft text-xs font-bold text-amber-deep">
              {initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user.full_name}</p>
              <button
                onClick={out}
                className="text-xs text-cream/70 hover:text-cream focus-visible:outline-2 focus-visible:outline-amber"
              >
                Keluar
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile & tablet: bilah atas + menu */}
      <div className="sticky top-0 z-30 lg:hidden">
        <div className="pt-safe flex h-14 items-center justify-between bg-dark px-4 text-cream">
          <div className="flex items-center gap-2.5">
            <BrandMark
              size={32}
              className="rounded-[9px] ring-1 ring-espresso-line"
            />
            <p className="font-display text-lg leading-none">
              Kopi Sewu{" "}
              <span className="font-sans text-[10px] font-bold tracking-[0.18em] text-amber">
                ADMIN
              </span>
            </p>
          </div>
          <button
            type="button"
            aria-label={open ? "Tutup menu" : "Buka menu"}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className="grid size-11 place-items-center rounded-xl bg-espresso-raised focus-visible:outline-2 focus-visible:outline-amber"
          >
            <Icon name={open ? "x" : "menu"} size={20} />
          </button>
        </div>
        {open && (
          <nav
            key={pathname}
            className="anim-drop absolute inset-x-0 top-full space-y-1 border-t border-espresso-line bg-dark p-3 text-cream shadow-float"
            aria-label="Menu utama"
          >
            <NavItems onPick={() => setOpen(false)} />
            <button
              onClick={out}
              className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-cream/70"
            >
              <Icon name="logout" size={18} /> Keluar ({user.full_name})
            </button>
          </nav>
        )}
      </div>

      <main className="min-w-0 flex-1 p-3 xs:p-4 sm:p-6">
        <FilterProvider>
          <Outlet />
        </FilterProvider>
      </main>
    </div>
  );
}
