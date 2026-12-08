import { useState, useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import Icon from "../Icon.jsx";
import SectionHead from "./SectionHead.jsx";
import { agoLabel } from "../../lib/liveCarts.js";

function MapFlyToController({ selectedCart }) {
  const map = useMap();
  const id = selectedCart?.id;

  // Terbang hanya saat pilihan berganti, BUKAN setiap posisi gerobak diperbarui live.
  useEffect(() => {
    if (selectedCart && selectedCart.coords) {
      map.flyTo(selectedCart.coords, 15, { duration: 1.1 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, map]);

  return null;
}

function createCartIcon(cart, isSelected) {
  const isActive = cart.status === "aktif";
  const bgColor = isActive ? (isSelected ? "#E67E22" : "#3E2723") : "#9CA3AF";
  const ringStyle = isSelected
    ? "box-shadow: 0 0 0 5px rgba(230, 126, 34, 0.32), 0 8px 16px rgba(0,0,0,0.25); transform: scale(1.12);"
    : "box-shadow: 0 4px 12px rgba(0,0,0,0.2);";

  const statusDot = isActive
    ? '<span style="position:absolute;top:-2px;right:-2px;width:10px;height:10px;background:#27AE60;border:2px solid #fff;border-radius:9999px;"></span>'
    : "";

  return L.divIcon({
    className: "kopi-sewu-marker",
    html: `
      <div style="
        position: relative;
        width: 42px;
        height: 42px;
        border-radius: 14px;
        background: ${bgColor};
        color: #FFFFFF;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 700;
        font-size: 12px;
        border: 2.5px solid #FFFFFF;
        transition: all 0.2s ease;
        ${ringStyle}
      ">
        ${cart.id}
        ${statusDot}
      </div>
    `,
    iconSize: [42, 42],
    iconAnchor: [21, 21],
    popupAnchor: [0, -22],
  });
}

export default function CartMapTracker({
  carts,
  loading = false,
  error = "",
  connected = false,
  onRetry,
}) {
  const [filterStatus, setFilterStatus] = useState("semua");
  const [selectedId, setSelectedId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 10000);
    return () => clearInterval(t);
  }, []);
  // Pilihan disimpan sebagai id; objeknya selalu diambil dari data live terbaru.
  const firstActive = carts.find((c) => c.status === "aktif") ?? carts[0];
  const selectedCart = carts.find((c) => c.id === selectedId) ?? firstActive;
  const setSelectedCart = (cart) => setSelectedId(cart.id);
  const activeCount = carts.filter((c) => c.status === "aktif").length;
  const filteredCarts = carts.filter((cart) => {
    if (filterStatus === "semua") return true;
    return cart.status === filterStatus;
  });

  const handleCopyLandmark = (e, cart) => {
    e.stopPropagation();
    navigator.clipboard.writeText(`${cart.name} — ${cart.landmark}`);
    setCopiedId(cart.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const batamCenter = [1.118, 104.005];

  return (
    <section
      id="lokasi-gerobak"
      className="mx-auto max-w-[1120px] scroll-mt-20 px-3 py-8 xs:px-4 sm:px-6 sm:py-12"
    >
      <SectionHead
        eyebrow="Peta Lokasi Real-Time"
        title="Titik Gerobak Mangkal di Batam"
        subtitle="Pilih gerobak di daftar atau ketuk pin pada peta untuk melihat patokan lokasi."
        right={
          <div
            className="grid grid-cols-3 gap-1 rounded-full bg-sand p-1 md:w-auto"
            role="tablist"
            aria-label="Filter status"
          >
            {[
              { key: "semua", label: "Semua" },
              { key: "aktif", label: "Mangkal" },
              { key: "tutup", label: "Tutup" },
            ].map((tab) => (
              <button
                key={tab.key}
                role="tab"
                type="button"
                aria-selected={filterStatus === tab.key}
                onClick={() => setFilterStatus(tab.key)}
                className={`h-10 rounded-full px-4 text-[13px] font-bold transition-all focus-visible:outline-2 focus-visible:outline-amber ${
                  filterStatus === tab.key
                    ? "bg-espresso text-cream shadow-card"
                    : "text-muted"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        }
      />

      {error && !carts.length && (
        <p
          role="alert"
          className="mb-3 rounded-2xl bg-red-soft p-4 text-center text-sm font-medium text-red"
        >
          Gagal memuat lokasi gerobak: {error}{" "}
          <button
            type="button"
            onClick={onRetry}
            className="font-bold underline"
          >
            Coba lagi
          </button>
        </p>
      )}
      {!loading && !error && activeCount === 0 && (
        <p
          role="status"
          className="mb-3 rounded-2xl bg-sand p-4 text-center text-sm font-semibold text-espresso"
        >
          Saat ini belum ada gerobak aktif beroperasi.
        </p>
      )}

      <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-12 lg:gap-5">
        <div className="rounded-3xl bg-white p-2.5 shadow-card lg:col-span-7 sm:p-3">
          <div className="relative h-[340px] w-full overflow-hidden rounded-[1.25rem] sm:h-[480px]">
            <MapContainer
              center={batamCenter}
              zoom={12}
              scrollWheelZoom={false}
              className="h-full w-full"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <MapFlyToController selectedCart={selectedCart} />
              {filteredCarts.map((cart) => (
                <Marker
                  key={cart.id}
                  position={cart.coords}
                  icon={createCartIcon(cart, selectedCart?.id === cart.id)}
                  eventHandlers={{ click: () => setSelectedCart(cart) }}
                >
                  <Popup>
                    <div className="min-w-[200px]">
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-espresso">
                          {cart.name}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${cart.status === "aktif" ? "bg-emerald-soft text-emerald" : "bg-sand text-muted"}`}
                        >
                          {cart.status === "aktif" ? "Mangkal" : "Tutup"}
                        </span>
                      </div>
                      <p className="mb-2 text-xs leading-snug text-muted">
                        {cart.landmark}
                      </p>
                      <div className="flex items-center justify-between border-t border-line pt-1.5 text-[11px] font-semibold text-espresso">
                        <span>
                          {cart.status === "aktif" && cart.live
                            ? `Live · ${agoLabel(cart.updatedAt, nowMs)}`
                            : `Barista: ${cart.barista}`}
                        </span>
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${cart.coords[0]},${cart.coords[1]}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-bold text-amber-deep hover:underline"
                        >
                          Rute <Icon name="external" size={12} />
                        </a>
                      </div>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 px-1.5 pb-0.5 pt-3 text-[11px] font-medium text-muted">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-emerald" /> Aktif
                mangkal
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-black/25" /> Sedang
                tutup
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`size-2 rounded-full ${connected ? "animate-pulse bg-emerald" : "bg-amber"}`}
              />
              {connected ? "Terhubung real-time" : "Memperbarui berkala"}
            </span>
          </div>
        </div>

        <div className="space-y-3 lg:col-span-5 lg:max-h-[560px] lg:overflow-y-auto lg:pr-1">
          {filteredCarts.map((cart) => {
            const isSelected = selectedCart?.id === cart.id;
            const isActive = cart.status === "aktif";
            return (
              <div
                key={cart.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedCart(cart)}
                onKeyDown={(e) =>
                  (e.key === "Enter" || e.key === " ") && setSelectedCart(cart)
                }
                className={`cursor-pointer rounded-3xl border-2 bg-white p-4 shadow-card transition duration-300 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-amber ${
                  isSelected
                    ? "border-amber shadow-float"
                    : "border-transparent"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`grid size-10 shrink-0 place-items-center rounded-xl text-xs font-extrabold ${
                        isActive
                          ? isSelected
                            ? "bg-gradient-amber text-white"
                            : "bg-espresso text-cream"
                          : "bg-sand text-muted"
                      }`}
                    >
                      {cart.id}
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate font-sans text-sm font-bold text-espresso">
                        {cart.name}
                      </h3>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs font-medium text-muted">
                        <span className="inline-flex items-center gap-1">
                          <Icon name="user" size={13} /> {cart.barista}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Icon name="clock" size={13} /> {cart.openHours}
                        </span>
                      </div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${isActive ? "bg-emerald-soft text-emerald" : "bg-sand text-muted"}`}
                  >
                    {isActive ? "MANGKAL" : "TUTUP"}
                  </span>
                </div>

                <p className="mt-3 flex items-start gap-1.5 border-t border-line pt-3 text-xs leading-relaxed text-muted">
                  <Icon
                    name="pin"
                    size={14}
                    className="mt-0.5 text-amber-deep"
                  />
                  <span>{cart.landmark}</span>
                </p>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={(e) => handleCopyLandmark(e, cart)}
                    className="flex h-11 items-center justify-center gap-1.5 rounded-full bg-sand text-xs font-bold text-espresso transition active:scale-[.98] focus-visible:outline-2 focus-visible:outline-amber"
                  >
                    {copiedId === cart.id ? (
                      <>
                        <Icon name="check" size={14} className="text-emerald" />
                        <span className="text-emerald">Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Icon name="copy" size={14} />
                        <span>Salin Patokan</span>
                      </>
                    )}
                  </button>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${cart.coords[0]},${cart.coords[1]}`}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="flex h-11 items-center justify-center gap-1.5 rounded-full border border-amber/30 bg-amber-soft text-xs font-bold text-amber-deep transition active:scale-[.98] focus-visible:outline-2 focus-visible:outline-amber"
                  >
                    <Icon name="navigation" size={14} /> Buka Maps
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
