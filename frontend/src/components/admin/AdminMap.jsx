import { useEffect, useMemo } from "react";
import L from "leaflet";
import {
  CircleMarker,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  Tooltip,
  useMap,
} from "react-leaflet";
import { ringkas, rupiah } from "../../lib/format.js";
import { agoLabel } from "../../lib/liveCarts.js";
import { getAdminCartPosition } from "../../lib/adminMap.js";

function Fit({ points }) {
  const map = useMap();
  useEffect(() => {
    if (!points.length) return;
    const bounds = L.latLngBounds(points);
    const currentBounds = map.getBounds();
    if (!currentBounds.isValid() || !currentBounds.contains(bounds))
      map.fitBounds(bounds, { padding: [32, 32], maxZoom: 14 });
  }, [map, points]);
  return null;
}

const STRONG = "#E67E22";
const SOFT = "#F2B880";

/** Pin lokasi (SVG inline, tanpa berkas gambar) dengan nomor peringkat omzet di dalamnya. */
function pinIcon(rank, size, fill) {
  const h = Math.round(size * 1.25);
  return L.divIcon({
    className: "ks-pin",
    iconSize: [size, h],
    iconAnchor: [size / 2, h], // ujung pin tepat di koordinat lokasi
    popupAnchor: [0, -h + 6],
    tooltipAnchor: [size / 2 - 2, -h / 2],
    html: `<div style="position:relative;width:${size}px;height:${h}px;filter:drop-shadow(0 2px 3px rgba(62,39,35,.45))">
      <svg viewBox="0 0 32 40" width="${size}" height="${h}" aria-hidden="true">
        <path d="M16 39C16 39 29 25.5 29 15.5A13 13 0 0 0 3 15.5C3 25.5 16 39 16 39Z" fill="${fill}" stroke="#fff" stroke-width="2.5"/>
        <circle cx="16" cy="15.5" r="9" fill="#fff"/>
      </svg>
      <span style="position:absolute;left:0;right:0;top:${Math.round(size * 0.2)}px;text-align:center;font:800 ${Math.round(size * 0.4)}px/1 'Plus Jakarta Sans',system-ui,sans-serif;color:#3E2723">${rank}</span>
    </div>`,
  });
}

const sizeFor = (rev, max) => Math.round(30 + Math.sqrt(rev / max) * 14); // 30–44 px

const GPS_FRESH_MS = 120_000; // sama dengan peta pelanggan: lewat 2 menit tanda "live" padam
const WIB_MS = (iso) => (iso ? Date.parse(`${iso}+07:00`) : null);

function Legend({ hasLive }) {
  return (
    <ul className="mt-2 grid gap-1.5 text-xs text-muted sm:grid-cols-2">
      <li className="flex items-start gap-2">
        <svg
          width="14"
          height="18"
          viewBox="0 0 32 40"
          className="mt-0.5 shrink-0"
          aria-hidden="true"
        >
          <path
            d="M16 39C16 39 29 25.5 29 15.5A13 13 0 0 0 3 15.5C3 25.5 16 39 16 39Z"
            fill={STRONG}
          />
          <circle cx="16" cy="15.5" r="7" fill="#fff" />
        </svg>
        <span>
          <b className="text-espresso">Pin</b> = tempat berjualan. Angka di
          dalamnya urutan paling laris (1 = pemasukan terbesar). Pin makin besar
          = makin laris.
        </span>
      </li>
      {hasLive && (
        <li className="flex items-start gap-2">
          <span
            className="mt-0.5 size-3.5 shrink-0 rounded-full border-[3px] border-emerald bg-espresso"
            aria-hidden="true"
          />
          <span>
            <b className="text-espresso">Lingkaran hijau</b> = gerobak yang
            sedang buka dan GPS-nya menyala.{" "}
            <b className="text-espresso">Abu-abu</b> = posisi terakhir (sinyal
            GPS lebih dari 2 menit lalu).
          </span>
        </li>
      )}
      <li className="sm:col-span-2">
        Ketuk pin untuk melihat pemasukan tempat itu.
      </li>
    </ul>
  );
}

/**
 * Peta Leaflet titik operasional. Pin bernomor = lokasi (peringkat & ukuran mengikuti omzet periode).
 * Lingkaran hijau = gerobak yang sedang aktif (posisi GPS live bila ada, selain itu titik lokasinya).
 */
export default function AdminMap({ locations, carts = [] }) {
  const ranked = useMemo(
    () =>
      [...locations].sort((a, b) => b.total_revenue_idr - a.total_revenue_idr),
    [locations],
  );
  const pts = useMemo(
    () => locations.map((l) => [l.latitude, l.longitude]),
    [locations],
  );
  const max = Math.max(1, ...locations.map((l) => l.total_revenue_idr));
  const total = locations.reduce((a, l) => a + l.total_revenue_idr, 0) || 1;
  const live = useMemo(
    () => carts.filter((c) => c.status === "aktif"),
    [carts],
  );
  const cartPositions = useMemo(
    () =>
      live.map((cart) => ({
        cart,
        position: getAdminCartPosition(cart, locations),
      })),
    [live, locations],
  );
  const fitPoints = useMemo(
    () => [
      ...pts,
      ...cartPositions.flatMap(({ position }) => (position ? [position] : [])),
    ],
    [pts, cartPositions],
  );
  return (
    <>
      <div className="h-72 overflow-hidden rounded-2xl ring-1 ring-line sm:h-80">
        <MapContainer
          center={[1.118, 104.005]}
          zoom={12}
          scrollWheelZoom={false}
          className="size-full"
          aria-label="Peta lokasi jualan Kopi Sewu"
        >
          <TileLayer
            attribution="&copy; OpenStreetMap"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Fit points={fitPoints} />
          {ranked.map((l, i) => (
            <Marker
              key={l.location_id}
              position={[l.latitude, l.longitude]}
              icon={pinIcon(
                i + 1,
                sizeFor(l.total_revenue_idr, max),
                i < 3 ? STRONG : SOFT,
              )}
              zIndexOffset={(ranked.length - i) * 10}
              title={l.location_name}
              alt={`Lokasi ${l.location_name}, peringkat ${i + 1}`}
            >
              <Tooltip direction="right">{l.location_name}</Tooltip>
              <Popup>
                <b>
                  #{i + 1} · {l.location_name}
                </b>
                <br />
                Pemasukan: {rupiah(l.total_revenue_idr)}
                <br />
                Sekitar {ringkas(l.revenue_per_hour_idr)} per jam buka
                <br />
                {Math.round((l.total_revenue_idr / total) * 100)}% dari seluruh
                pemasukan
              </Popup>
            </Marker>
          ))}
          {cartPositions.map(({ cart: c, position: pos }) => {
            const hasGps =
              c.current_latitude != null &&
              c.current_longitude != null &&
              Number.isFinite(Number(c.current_latitude)) &&
              Number.isFinite(Number(c.current_longitude));
            const at = WIB_MS(c.last_updated_at);
            const fresh = hasGps && at != null && Date.now() - at < GPS_FRESH_MS;
            return pos ? (
              <CircleMarker
                key={c.cart_id}
                center={pos}
                radius={7}
                pathOptions={{
                  color: !hasGps || fresh ? "#27AE60" : "#9a8a80",
                  weight: 3,
                  fillColor: "#3E2723",
                  fillOpacity: 1,
                }}
              >
                <Tooltip permanent direction="top" offset={[0, -6]}>
                  {c.cart_name}
                  {hasGps && at != null && (
                    <span className="block text-[10px] font-normal">
                      {fresh ? "GPS live" : `GPS ${agoLabel(at)}`}
                    </span>
                  )}
                </Tooltip>
              </CircleMarker>
            ) : null;
          })}
        </MapContainer>
      </div>
      <Legend hasLive={live.length > 0} />
    </>
  );
}
