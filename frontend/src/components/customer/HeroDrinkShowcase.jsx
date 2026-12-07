import { useEffect, useMemo, useState } from "react";
import CupArt from "./CupArt.jsx";
import { rupiah, ringkas } from "../../lib/format.js";

const INTERVAL_MS = 3800;

/**
 * Visual hero: foto minuman dari DB bergantian (crossfade), lencana nama + harga ikut berubah.
 * Kalau belum ada foto / semua foto gagal dimuat, kembali ke ilustrasi CupArt + "Mulai dari".
 * Dirender sebagai fragment: induknya (HeroSection) harus `relative`.
 */
export default function HeroDrinkShowcase({ menus = [] }) {
  const [failed, setFailed] = useState(() => new Set());
  const [loaded, setLoaded] = useState(() => new Set());
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  // Hanya cup yang tersedia & punya foto (botolan tidak ikut agar tampilan seragam)
  const slides = useMemo(
    () =>
      menus.filter(
        (m) =>
          m.unit_type === "cup" &&
          m.is_available &&
          m.image_url &&
          !failed.has(m.menu_id),
      ),
    [menus, failed],
  );

  const reduceMotion =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    if (slides.length < 2 || paused || reduceMotion) return;
    const t = setInterval(
      () => setIndex((i) => (i + 1) % slides.length),
      INTERVAL_MS,
    );
    return () => clearInterval(t);
  }, [slides.length, paused, reduceMotion]);

  // Daftar slide bisa menyusut (foto gagal) -> jaga indeks tetap valid
  const current = slides.length ? index % slides.length : 0;
  const next = slides.length > 1 ? (current + 1) % slides.length : -1;
  const active = slides[current];

  const markFailed = (id) =>
    setFailed((s) => (s.has(id) ? s : new Set(s).add(id)));
  const markLoaded = (id) =>
    setLoaded((s) => (s.has(id) ? s : new Set(s).add(id)));

  // Fallback: ilustrasi lama
  if (!active) {
    const cups = menus.filter((m) => m.unit_type === "cup").map((m) => m.price);
    const min = cups.length ? Math.min(...cups) : null;
    return (
      <>
        <CupArt className="anim-float relative mx-auto w-[72%] drop-shadow-[0_24px_30px_rgba(0,0,0,.35)]" />
        <div className="glass-dark anim-float absolute -right-1 bottom-10 rounded-2xl px-3.5 py-2 shadow-float xs:-right-3">
          <div className="text-[10.5px] font-semibold text-espresso-muted">
            Mulai dari
          </div>
          <div className="text-base font-extrabold text-amber">
            {min === null ? "—" : `Rp ${ringkas(min)}`}
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <div
        className="relative mx-auto aspect-square w-[82%] lg:aspect-[4/5] lg:w-[74%] overflow-hidden rounded-[2rem] bg-gradient-to-b from-[#fff3e4] to-[#f3d9bc] shadow-float ring-1 ring-white/20"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        role="img"
        aria-label={`Foto ${active.menu_name}`}
      >
        {/* Ilustrasi sebagai alas selama foto pertama belum selesai dimuat */}
        {!loaded.has(active.menu_id) && (
          <CupArt className="absolute inset-0 m-auto h-[70%] opacity-60" />
        )}
        {slides.map((m, i) =>
          i === current || i === next ? (
            <img
              key={m.menu_id}
              src={m.image_url}
              alt=""
              decoding="async"
              referrerPolicy="no-referrer"
              onLoad={() => markLoaded(m.menu_id)}
              onError={() => markFailed(m.menu_id)}
              className={`absolute inset-0 size-full object-contain p-2 mix-blend-multiply lg:p-4 transition-opacity duration-700 ${
                i === current && loaded.has(m.menu_id)
                  ? "opacity-100"
                  : "opacity-0"
              }`}
            />
          ) : null,
        )}
      </div>

      <div
        key={active.menu_id}
        className="anim-rise absolute bottom-8 right-0 max-w-[65%] rounded-2xl bg-espresso/95 px-3 py-1.5 shadow-float ring-1 ring-white/15 lg:-right-3 lg:bottom-10 lg:px-3.5 lg:py-2"
        aria-live="polite"
      >
        <div className="truncate text-[10.5px] font-semibold text-espresso-muted">
          {active.menu_name}
        </div>
        <div className="text-base font-extrabold text-amber">
          {rupiah(active.price)}
        </div>
      </div>

      {slides.length > 1 && (
        <div className="mt-3 flex justify-center gap-1.5">
          {slides.map((m, i) => (
            <button
              key={m.menu_id}
              type="button"
              aria-label={`Tampilkan ${m.menu_name}`}
              onClick={() => setIndex(i)}
              className={`h-1.5 rounded-full transition-all ${
                i === current ? "w-5 bg-amber" : "w-1.5 bg-white/30"
              }`}
            />
          ))}
        </div>
      )}
    </>
  );
}
