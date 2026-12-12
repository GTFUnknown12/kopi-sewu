import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../lib/auth.jsx";
import { useResource } from "../lib/adminData.js";
import {
  MENU_PLACEHOLDER,
  endShift,
  getCurrentShift,
  getDayTransactions,
  getStaffLocations,
  jamWib,
  localTxId,
  startShift,
  submitTransaction,
  tanggalPanjang,
  toList,
  useClosingClock,
  useRemote,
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
import {
  ClosingNotice,
  EndShiftSheet,
  ShiftResultSheet,
  StartShiftSheet,
} from "../components/staff/Shift.jsx";
import HistoryPanel from "../components/staff/History.jsx";
import { useLocationSharing } from "../lib/useLocationSharing.js";

// Hanya saat `npm run dev`: /staf?preview=1 melewati login supaya bisa dipratinjau di banyak ukuran HP.
const DEMO_USER = {
  full_name: "Rani",
  role: "staff",
  assigned_cart_id: "CRT-01",
};
const DEMO_CART = {
  cart_name: "Gerobak Sewu 01",
  default_mode: "mangkal",
  home_location_id: "LOC-02",
  home_location_name: "Tiban Centre (Jl. Gajah Mada)",
  unit_type: "gerobak_keliling",
};

function nearestLocationId(locations, coordinates) {
  if (!coordinates) return null;
  const valid = locations.filter(
    (location) =>
      Number.isFinite(Number(location.latitude)) &&
      Number.isFinite(Number(location.longitude)),
  );
  if (!valid.length) return null;
  const radians = (value) => (value * Math.PI) / 180;
  const distance = (location) => {
    const lat = Number(location.latitude);
    const lng = Number(location.longitude);
    const dLat = radians(lat - coordinates.latitude);
    const dLng = radians(lng - coordinates.longitude);
    const h =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(radians(coordinates.latitude)) *
        Math.cos(radians(lat)) *
        Math.sin(dLng / 2) ** 2;
    return 6371000 * 2 * Math.asin(Math.sqrt(h));
  };
  return valid.reduce((nearest, location) =>
    !nearest || distance(location) < distance(nearest) ? location : nearest,
  ).location_id;
}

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
  // Data contoh HANYA untuk pratinjau dev (?preview=1). Di produksi, endpoint hilang = error jelas.
  const realOnly = (r, label) =>
    !preview && r.isPlaceholder
      ? {
          ...r,
          data: null,
          isPlaceholder: false,
          error: `${label} belum tersedia di server.`,
        }
      : r;
  const menuRes = realOnly(
    useResource("/menu", MENU_PLACEHOLDER),
    "Daftar menu",
  );
  const menu = useMemo(() => toList(menuRes.data, "menu"), [menuRes.data]);

  const [view, setView] = useState("kasir"); // "kasir" | "riwayat"
  const [previewActive, setPreviewActive] = useState(false);
  const [sheet, setSheet] = useState(null); // "start" | "end"
  const [sheetBusy, setSheetBusy] = useState(false);
  const [sheetError, setSheetError] = useState("");
  const [shiftResult, setShiftResult] = useState(null);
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
  const seq = useRef(0);

  // Status shift & transaksi hari ini berasal dari SERVER (satu-satunya sumber kebenaran).
  const skipNet = !user || preview;
  const shiftRes = useRemote(getCurrentShift, [], { skip: skipNet });
  const locationsRes = useRemote(getStaffLocations, [], { skip: skipNet });
  const snap = shiftRes.data;
  const activeShift = snap?.shift ?? null;
  const cart = snap?.cart ?? (preview ? DEMO_CART : null);
  const fixedLocation = cart?.unit_type === "outlet_tetap";
  const today = snap?.wib?.date;
  const dayRes = useRemote(() => getDayTransactions(today), [today], {
    skip: skipNet || !today,
  });
  const clock = useClosingClock(snap);
  const active = preview ? previewActive : !!activeShift;
  const reloadShift = shiftRes.reload;
  const reloadDay = dayRes.reload;

  // Jam closing terlewati saat halaman terbuka: muat ulang agar status kunci mengikuti server.
  useEffect(() => {
    if (clock?.closed && snap && !snap.closing.is_closed) {
      reloadShift();
      reloadDay();
    }
  }, [clock?.closed]); // eslint-disable-line react-hooks/exhaustive-deps

  // Kembali dari tab Riwayat: ringkasan shift harus ikut perubahan.
  useEffect(() => {
    if (view === "kasir" && today) reloadDay();
  }, [view]); // eslint-disable-line react-hooks/exhaustive-deps

  const shiftRows = useMemo(
    () =>
      (dayRes.data?.rows ?? []).filter(
        (r) => activeShift && r.shift_id === activeShift.shift_id,
      ),
    [dayRes.data, activeShift],
  );
  const shift = {
    items: shiftRows.reduce((s, r) => s + r.qty, 0),
    omzet: shiftRows.reduce((s, r) => s + r.total_price, 0),
    count: shiftRows.length,
    last: shiftRows[0] ? `${shiftRows[0].time} WIB` : "",
  };
  const soldCups = (dayRes.data?.rows ?? [])
    .filter(
      (r) =>
        activeShift &&
        r.shift_id === activeShift.shift_id &&
        r.unit_type === "cup",
    )
    .reduce((s, r) => s + r.qty, 0);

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

  // Selama shift aktif, posisi GPS dikirim terus ke server -> tampil live di peta customer.
  const { gps, coordinates, refresh: updateGps } = useLocationSharing({
    enabled: !!activeShift && !preview && !fixedLocation && !clock?.closed,
    onDenied: () => setDeniedOpen(true),
    onShiftGone: () => {
      reloadShift();
    },
  });

  if (!user) return <Navigate to="/" replace />;
  if (user.role === "admin") return <Navigate to="/admin" replace />;

  const visible = menu.filter((m) => cat === "Semua" || m.category === cat);
  const cartName = !user.assigned_cart_id
    ? "Gerobak"
    : fixedLocation
      ? "Outlet"
      : `Gerobak ${user.assigned_cart_id.replace("CRT-", "")}`;

  const save = async () => {
    if (!active) {
      setInvalid(true);
      setBanner({
        kind: "error",
        text: "Mulai shift terlebih dahulu untuk mencatat transaksi.",
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (!lines.length || saving) return;
    if (clock?.closed) {
      setBanner({
        kind: "error",
        text: `Sudah lewat jam closing (${clock.closingTime}).`,
      });
      return;
    }
    setInvalid(false);
    setSaving(true);
    try {
      const payload = {
        mode,
        location_id: activeShift?.location_id,
        payment_method: payment,
        items: lines.map(({ menu_id, qty: q }) => ({ menu_id, qty: q })),
      };
      // Pratinjau dev tanpa login: struk lokal bertanda demo. Selain itu SELALU ke server.
      const res = preview ? { demo: true } : await submitTransaction(payload);
      seq.current += 1;
      const time = jamWib();
      setReceipt({
        id: res.transaction_id
          ? `#${res.transaction_id}${res.transaction_ids?.length > 1 ? ` (+${res.transaction_ids.length - 1})` : ""}`
          : localTxId(seq.current),
        demo: res.demo,
        qty: totalQty,
        total: res.total_price ?? total,
        lines,
        payment,
        mode,
        time,
      });
      reloadDay();
    } catch (e) {
      setBanner({
        kind: "error",
        text: e.message || "Gagal menyimpan. Coba lagi.",
      });
      // shift/closing berubah di server (mis. sudah closing): sinkronkan tampilan
      if (e.status === 409 || e.status === 403) reloadShift();
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    setReceipt(null);
    mode === "satuan" ? setQty({}) : setBatch({});
  };

  const notify = (kind, text) => setBanner({ kind, text });
  const locationName = fixedLocation
    ? cart?.home_location_name ?? "Lokasi outlet belum diatur"
    : "Lokasi diambil dari GPS";

  const toggleShift = (on) => {
    if (sheetBusy) return;
    if (preview) {
      setPreviewActive(on);
      if (on) setInvalid(false);
      return;
    }
    setSheetError("");
    if (on) {
      if (clock?.closed) {
        setBanner({
          kind: "error",
          text: `Sudah lewat jam closing (${clock.closingTime}). Shift baru tidak bisa dimulai.`,
        });
        return;
      }
      setInvalid(false);
      setSheet("start");
    } else if (activeShift) setSheet("end");
  };

  const submitStart = async (inputs) => {
    setSheetBusy(true);
    setSheetError("");
    try {
      const locationInputs =
        !fixedLocation && coordinates
          ? {
              latitude: coordinates.latitude,
              longitude: coordinates.longitude,
            }
          : {};
      const locationId = fixedLocation
        ? (cart?.home_location_id ??
          toList(locationsRes.data, "locations")[0]?.location_id)
        : (nearestLocationId(
            toList(locationsRes.data, "locations"),
            coordinates,
          ) ??
          cart?.home_location_id ??
          toList(locationsRes.data, "locations")[0]?.location_id);
      await startShift({
        ...inputs,
        ...(locationId ? { location_id: locationId } : {}),
        ...locationInputs,
      });
      setSheet(null);
      setBanner({ kind: "success", text: "Shift dimulai. Selamat jualan!" });
      reloadShift();
      reloadDay();
    } catch (e) {
      setSheetError(e.message);
      if (e.status === 409) reloadShift();
    } finally {
      setSheetBusy(false);
    }
  };

  const submitEnd = async (payload) => {
    setSheetBusy(true);
    setSheetError("");
    try {
      const r = await endShift(payload);
      setSheet(null);
      setShiftResult(r);
      reloadShift();
      reloadDay();
    } catch (e) {
      setSheetError(e.message);
      if (e.status === 409) reloadShift();
    } finally {
      setSheetBusy(false);
    }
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

        {!preview && shiftRes.error && !snap && (
          <p
            role="alert"
            className="mb-3 rounded-xl bg-red-soft p-4 text-center text-sm font-medium text-red"
          >
            {shiftRes.error}{" "}
            <button
              type="button"
              onClick={reloadShift}
              className="font-bold underline"
            >
              Coba lagi
            </button>
          </p>
        )}
        <ClosingNotice clock={clock} />

        <div
          role="tablist"
          className="mb-3 grid grid-cols-2 gap-1 rounded-xl bg-sand p-1"
        >
          {[
            ["kasir", "Kasir"],
            ["riwayat", "Riwayat Harian"],
          ].map(([v, label]) => (
            <button
              key={v}
              role="tab"
              type="button"
              aria-selected={view === v}
              disabled={v === "riwayat" && !today}
              onClick={() => setView(v)}
              className={`h-11 rounded-lg text-sm font-bold transition-all focus-visible:outline-2 focus-visible:outline-amber disabled:opacity-50 ${
                view === v ? "bg-espresso text-cream shadow-card" : "text-muted"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {view === "riwayat" && today ? (
          <HistoryPanel
            today={today}
            menu={menu}
            notify={notify}
            onChanged={reloadDay}
          />
        ) : (
          <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-5">
            <div className="min-w-0 space-y-3 lg:sticky lg:top-20 lg:space-y-4">
              <StatusCard
                active={active}
                invalid={invalid && !active}
                onChange={toggleShift}
              />
              {activeShift && (
                <p className="text-sm font-semibold text-muted">
                  Mode {activeShift.mode_operasi} · Dibawa {activeShift.cup_dibawa} cup dan {activeShift.botol_dibawa ?? 0} botol
                </p>
              )}
              <LocationCard
                fixedLocation={fixedLocation}
                locationName={locationName}
                gps={gps}
                onUpdateGps={updateGps}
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

            <div className="min-w-0 space-y-3 lg:space-y-4">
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
        )}
      </main>

      {view === "kasir" && (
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
              disabled={
                saving ||
                !!clock?.closed ||
                (totalQty === 0 && active)
              }
              className="bg-gradient-amber h-12 shrink-0 rounded-xl px-4 text-[15px] font-bold text-white shadow-cta transition active:scale-[.97] disabled:opacity-50 xs:px-6"
            >
              {saving ? "Menyimpan…" : "Simpan Transaksi"}
            </button>
          </div>
        </section>
      )}

      {sheet === "start" && (
        <StartShiftSheet
          defaultMode={cart?.default_mode}
          locationName={locationName}
          fixedLocation={fixedLocation}
          busy={sheetBusy}
          error={sheetError}
          onSubmit={submitStart}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === "end" && activeShift && (
        <EndShiftSheet
          shift={activeShift}
          soldCup={soldCups}
          soldBottles={shiftRows.filter((r) => r.unit_type === "botol").reduce((total, r) => total + r.qty, 0)}
          busy={sheetBusy}
          error={sheetError}
          onSubmit={submitEnd}
          onClose={() => setSheet(null)}
        />
      )}
      {shiftResult && (
        <ShiftResultSheet
          result={shiftResult}
          onClose={() => setShiftResult(null)}
        />
      )}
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
