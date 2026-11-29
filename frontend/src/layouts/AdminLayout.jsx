import { Navigate, NavLink, Outlet, useNavigate } from "react-router-dom";
import Logo from "../components/Logo.jsx";
import { useAuth } from "../lib/auth.jsx";

const NAV = [
  {
    to: "/admin",
    label: "Ringkasan",
    end: true,
    d: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  },
  {
    to: "/admin/gerobak",
    label: "Gerobak & Staf",
    d: "M3 4h2l2.5 11h10L20 7H6M9 19.5h.01M17 19.5h.01",
  },
  {
    to: "/admin/laporan",
    label: "Laporan",
    d: "M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5",
  },
];

function Icon({ d }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  if (!user) return <Navigate to="/" replace />;
  if (user.role !== "admin") return <Navigate to="/staf" replace />;

  return (
    <div className="min-h-screen lg:flex">
      <aside className="flex flex-col bg-dark px-4 py-5 text-cream lg:sticky lg:top-0 lg:h-screen lg:w-[200px] lg:shrink-0">
        <div className="flex items-center gap-3 lg:block">
          <Logo size={36} />
          <div className="lg:mt-3">
            <p className="font-display text-2xl leading-none">Kopi Sewu</p>
            <p className="mt-1 text-[11px] tracking-widest text-cream/60">
              ADMIN
            </p>
          </div>
        </div>

        <nav
          className="mt-4 flex gap-1 overflow-x-auto lg:mt-10 lg:block lg:space-y-1"
          aria-label="Menu utama"
        >
          <p className="mb-2 hidden text-[10px] tracking-widest text-cream/50 lg:block">
            RUANG KERJA
          </p>
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-3 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-semibold ${isActive ? "bg-espresso text-cream" : "text-cream/70 hover:bg-white/5"}`
              }
            >
              <Icon d={n.d} />
              {n.label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-4 lg:mt-auto">
          <div className="mb-4 hidden rounded-2xl bg-white/5 p-4 lg:block">
            <p className="font-display text-lg leading-snug">
              Setiap cup, cerita baru.
            </p>
            <p className="mt-1 text-[11px] text-cream/60">
              Semangat melayani Batam.
            </p>
          </div>
          <div className="border-t border-white/10 pt-4">
            <p className="text-sm font-semibold">{user.full_name}</p>
            <button
              onClick={() => {
                logout();
                nav("/");
              }}
              className="mt-2 text-sm text-cream/70 hover:text-cream"
            >
              Keluar
            </button>
          </div>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 sm:p-6">
        <Outlet />
      </main>
    </div>
  );
}
