import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../lib/auth.jsx";
import { useResource } from "../lib/adminData.js";
import {
  LOCATIONS_PLACEHOLDER,
  MENU_PLACEHOLDER,
  jamWib,
  localTxId,
  submitTransaction,
  tanggalPanjang,
  toList,
} from "../lib/staffData.js";
import { rupiah } from "../lib/format.js";
import Icon from "../components/Icon.jsx";
import PlaceholderBadge from "../components/PlaceholderBadge.jsx";
import StaffHeader, { useOnline } from "../components/staff/StaffHeader.jsx";
import {
  LocationCard,
  ShiftSummary,
  StatusCard,
} from "../components/staff/OpsCards.jsx";
import {
  BatchList,
  CategoryChips,
  MenuGrid,
  ModeTabs,
  PaymentPicker,
} from "../components/staff/Pos.jsx";
import {
  Banner,
  LocationDenied,
  ReceiptSheet,
} from "../components/staff/Overlays.jsx";

// Hanya saat `npm run dev`: /staf?preview=1 melewati login supaya bisa dipratinjau di banyak ukuran HP.
const DEMO_USER = {
  full_name: "Rani",
  role: "staff",
  assigned_cart_id: "CRT-01",
};

/** Biarkan konten sampai ke area notch/poni HP hanya selama halaman staf terbuka (admin tidak terpengaruh). */
function useViewportCover() {
  useEffect(() => {
    const meta = document.querySelector('meta[name="viewport"]');
    if (!meta) return;
    const old = meta.getAttribute("content");
    meta.setAttribute(
      "content",
      "width=device-width, initial-scale=1.0, viewport-fit=cover",
    );
    return () => meta.setAttribute("content", old);
  }, []);
}

export default function StaffPortal() {
  const { user: authUser, logout } = useAuth();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const preview = import.meta.env.DEV && params.get("preview") === "1";
  const user = authUser ?? (preview ? DEMO_USER : null);
  useViewportCover();

  const online = useOnline();
  const menuRes = useResource("/menu", MENU_PLACEHOLDER);
  const locRes = useResource("/locations", LOCATIONS_PLACEHOLDER);
  const menu = useMemo(() => toList(menuRes.data, "menu"), [menuRes.data]);
  const locations = useMemo(
    () => toList(locRes.data, "locations"),
    [locRes.data],
  );

  const [active, setActive] = useState(false);
  const [locationId, setLocationId] = useState("");
  const [gps, setGps] = useState({ state: "idle", time: "" });
  const [mode, setMode] = useState("satuan");
  const [cat, setCat] = useState("Semua");
  const [qty, setQty] = useState({});
  const [batch, setBatch] = useState({});
  const [payment, setPayment] = useState("Tunai");
  const [invalid, setInvalid] = useState(false);
  const [banner, setBanner] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [deniedOpen, setDeniedOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [shift, setShift] = useState({
    items: 0,
    omzet: 0,
    count: 0,
    last: "",
  });
  const seq = useRef(0);

  useEffect(() => {
    if (!banner) return;
    const t = setTimeout(() => setBanner(null), 3200);
    return () => clearTimeout(t);
  }, [banner]);

  const byId = useMemo(
    () => Object.fromEntries(menu.map((m) => [m.menu_id, m])),
    [menu],
  );
  const current = mode === "satuan" ? qty : batch;
  const lines = useMemo(
    () =>
      Object.entries(current)
        .filter(([id, n]) => n > 0 && byId[id])
        .map(([id, n]) => ({
          menu_id: id,
          qty: n,
          name: byId[id].menu_name,
          price: byId[id].price,
        })),
    [current, byId],
  );
  const totalQty = lines.reduce((s, l) => s + l.qty, 0);
  const total = lines.reduce((s, l) => s + l.qty * l.price, 0);

  const step = useCallback(
    (id, d) =>
      setQty((q) => ({
        ...q,
        [id]: Math.min(100, Math.max(0, (q[id] ?? 0) + d)),
      })),
    [],
  );
  const setBatchQty = useCallback(
    (id, n) =>
      setBatch((b) => ({ ...b, [id]: Math.min(100, Math.max(0, n || 0)) })),
    [],
  );

  const updateGps = useCallback(() => {
    if (!("geolocation" in navigator))
      return setGps({ state: "error", time: "" });
    setGps({ state: "loading", time: "" });
    navigator.geolocation.getCurrentPosition(
      () => setGps({ state: "ok", time: jamWib() }),
      (err) => {
        if (err.code === 1) {
          setGps({ state: "denied", time: "" });
          setDeniedOpen(true);
        } else setGps({ state: "error", time: "" });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 },
    );
  }, []);

  if (!user) return <Navigate to="/" replace />;
  if (user.role === "admin") return <Navigate to="/admin" replace />;

  const visible = menu.filter((m) => cat === "Semua" || m.category === cat);
  const cartName = !user.assigned_cart_id
    ? "Gerobak"
    : user.assigned_cart_id === "CRT-00"
      ? "Outlet"
      : `Gerobak ${user.assigned_cart_id.replace("CRT-", "")}`;

  const save = async () => {
    if (!active || !locationId) {
      setInvalid(true);
      setBanner({
        kind: "error",
        text: "Aktifkan status & pilih lokasi dulu!",
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (!lines.length || saving) return;
    setInvalid(false);
    setSaving(true);
    try {
      const res = await submitTransaction({
        mode,
        location_id: locationId,
        payment_method: payment,
        items: lines.map(({ menu_id, qty: q }) => ({ menu_id, qty: q })),
      });
      seq.current += 1;
      const time = jamWib();
      setReceipt({
        id: res.transaction_id
          ? `#${res.transaction_id}`
          : localTxId(seq.current),
        demo: res.demo,
        qty: totalQty,
        total: res.total_price ?? total,
        lines,
        payment,
        mode,
        time,
      });
      setShift((s) => ({
        items: s.items + totalQty,
        omzet: s.omzet + total,
        count: s.count + 1,
        last: time,
      }));
    } catch (e) {
      setBanner({
        kind: "error",
        text: e.message || "Gagal menyimpan. Coba lagi.",
      });
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    setReceipt(null);
    mode === "satuan" ? setQty({}) : setBatch({});
  };

  const out = () => {
    logout();
    nav("/");
  };

  return (
    <div className="min-h-dvh bg-cream">
      <StaffHeader
        cartLabel={cartName}
        name={`${user.full_name} · Staf`}
        online={online}
        onLogout={out}
      />

      {banner && (
        <div className="pointer-events-none fixed inset-x-3 top-[4.5rem] z-40 mx-auto max-w-md sm:top-20">
          <Banner kind={banner.kind}>{banner.text}</Banner>
        </div>
      )}

      <main className="mx-auto max-w-[1120px] px-3 pb-36 pt-4 xs:px-4 sm:px-6 sm:pb-12 sm:pt-7">
        <div className="mb-4 sm:mb-6">
          <h1 className="text-[1.5rem] leading-tight text-espresso sm:text-[2rem]">
            Selamat jualan, {user.full_name}!
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-muted">
            <Icon name="calendar" size={14} /> {tanggalPanjang()}
          </p>
        </div>

        <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-5">
          <div className="space-y-3 lg:sticky lg:top-20 lg:space-y-4">
            <StatusCard
              active={active}
              invalid={invalid && !active}
              onChange={(v) => {
                setActive(v);
                if (v) setInvalid(false);
              }}
            />
            <LocationCard
              locations={locations}
              locationId={locationId}
              onLocation={(v) => {
                setLocationId(v);
                if (v) setInvalid(false);
              }}
              gps={gps}
              onUpdateGps={updateGps}
              invalid={invalid && !locationId}
              isPlaceholder={locRes.isPlaceholder}
            />
            <div className="hidden lg:block">
              <ShiftSummary
                cups={shift.items}
                omzet={rupiah(shift.omzet)}
                last={shift.last}
                count={shift.count}
              />
            </div>
          </div>

          <div className="space-y-3 lg:space-y-4">
            <section className="rounded-2xl bg-white p-3 shadow-card xs:p-3.5 sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-2 px-0.5">
                <div className="flex items-center gap-2 text-sm font-bold text-espresso">
                  <span className="grid size-7 place-items-center rounded-lg bg-amber-soft text-amber-deep">
                    <Icon name="receipt" size={16} />
                  </span>
                  Input Transaksi
                </div>
                <PlaceholderBadge
                  show={menuRes.isPlaceholder}
                  endpoint="GET /api/v1/menu"
                />
              </div>
              <ModeTabs mode={mode} onMode={setMode} />

              {menuRes.loading ? (
                <p className="mt-4 rounded-xl bg-cream p-6 text-center text-sm text-muted">
                  Memuat menu…
                </p>
              ) : menuRes.error ? (
                <p
                  role="alert"
                  className="mt-4 rounded-xl bg-red-soft p-4 text-center text-sm font-medium text-red"
                >
                  {menuRes.error}
                </p>
              ) : mode === "satuan" ? (
                <>
                  <CategoryChips value={cat} onChange={setCat} />
                  <MenuGrid items={visible} qty={qty} onStep={step} />
                  <PaymentPicker value={payment} onChange={setPayment} />
                </>
              ) : (
                <>
                  <BatchList items={menu} qty={batch} onSet={setBatchQty} />
                  <PaymentPicker value={payment} onChange={setPayment} />
                </>
              )}
            </section>

            <div className="lg:hidden">
              <ShiftSummary
                cups={shift.items}
                omzet={rupiah(shift.omzet)}
                last={shift.last}
                count={shift.count}
              />
            </div>
          </div>
        </div>
      </main>

      <section
        aria-label="Ringkasan checkout"
        className="bg-gradient-espresso pb-safe fixed inset-x-0 bottom-0 z-30 text-cream shadow-float lg:static lg:mx-auto lg:mb-10 lg:max-w-[1120px] lg:rounded-2xl lg:px-2"
      >
        <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-3 px-3 py-3 xs:px-4 sm:px-6 lg:px-4">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-espresso-muted">
              {mode === "batch" ? "Total rekap" : "Total"} · {payment}
            </div>
            <div className="truncate text-base font-extrabold tabular-nums xs:text-lg">
              {totalQty} item <span className="text-amber">•</span>{" "}
              {rupiah(total)}
            </div>
          </div>
          <button
            type="button"
            onClick={save}
            disabled={saving || (totalQty === 0 && active && !!locationId)}
            className="bg-gradient-amber h-12 shrink-0 rounded-xl px-4 text-[15px] font-bold text-white shadow-cta transition active:scale-[.97] disabled:opacity-50 xs:px-6"
          >
            {saving ? "Menyimpan…" : "Simpan Transaksi"}
          </button>
        </div>
      </section>

      {receipt && <ReceiptSheet tx={receipt} onNew={reset} />}
      {deniedOpen && (
        <LocationDenied
          onClose={() => setDeniedOpen(false)}
          onRetry={() => {
            setDeniedOpen(false);
            updateGps();
          }}
        />
      )}
    </div>
  );
}
