import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { api } from "./api.js";

// Filter periode & gerobak yang dipakai bersama halaman Ringkasan, Laporan, Menu.
// Rentang data diambil dari DB (GET /dashboard/range) sehingga preset selalu relatif terhadap data yang ada.
const Ctx = createContext(null);
const KEY = "ks_admin_filter";

const addDays = (iso, n) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const monthStart = (iso) => `${iso.slice(0, 8)}01`;

export const PRESETS = [
  ["all", "Semua data"],
  ["bulan", "Bulan terakhir"],
  ["30d", "30 hari"],
  ["7d", "7 hari"],
];

function presetRange(preset, range) {
  if (!range?.max) return null;
  if (preset === "all") return { start: range.min, end: range.max };
  if (preset === "bulan")
    return {
      start:
        monthStart(range.max) < range.min ? range.min : monthStart(range.max),
      end: range.max,
    };
  const n = preset === "7d" ? 7 : 30;
  const s = addDays(range.max, -(n - 1));
  return { start: s < range.min ? range.min : s, end: range.max };
}

const read = () => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY)) ?? {};
  } catch {
    return {};
  }
};

export function FilterProvider({ children }) {
  const [info, setInfo] = useState({ range: null, carts: [], error: "" });
  const [f, setF] = useState(() => ({
    preset: "all",
    cart: "ALL",
    start: "",
    end: "",
    ...read(),
  }));

  useEffect(() => {
    let alive = true;
    api("/dashboard/range")
      .then(
        (r) =>
          alive &&
          setInfo({
            range: { min: r.min, max: r.max },
            carts: r.carts,
            error: "",
          }),
      )
      .catch(
        (e) => alive && setInfo({ range: null, carts: [], error: e.message }),
      );
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(f));
    } catch {
      /* abaikan */
    }
  }, [f]);

  const effective = useMemo(() => {
    if (f.preset === "custom" && f.start && f.end)
      return { start: f.start, end: f.end };
    return presetRange(f.preset === "custom" ? "all" : f.preset, info.range);
  }, [f, info.range]);

  const setPreset = useCallback(
    (preset) => setF((x) => ({ ...x, preset })),
    [],
  );
  const setCustom = useCallback(
    (start, end) => setF((x) => ({ ...x, preset: "custom", start, end })),
    [],
  );
  const setCart = useCallback((cart) => setF((x) => ({ ...x, cart })), []);

  const value = {
    ...info,
    preset: f.preset,
    cart: f.cart,
    start: effective?.start ?? "",
    end: effective?.end ?? "",
    ready:
      Boolean(effective) ||
      (!info.range && Boolean(info.error)) ||
      (info.range && !info.range.max),
    setPreset,
    setCustom,
    setCart,
    /** query string untuk endpoint dashboard */
    qs: (extra = {}) => {
      const p = new URLSearchParams();
      if (effective) {
        p.set("start_date", effective.start);
        p.set("end_date", effective.end);
      }
      p.set("cart_id", f.cart);
      for (const [k, v] of Object.entries(extra))
        if (v !== undefined && v !== "" && v !== null) p.set(k, v);
      return p.toString();
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useFilters = () => useContext(Ctx);
