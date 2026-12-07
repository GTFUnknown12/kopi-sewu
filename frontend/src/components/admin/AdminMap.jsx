import { useEffect } from "react";
import {
  CircleMarker,
  MapContainer,
  TileLayer,
  Tooltip,
  useMap,
} from "react-leaflet";
import { ringkas, rupiah } from "../../lib/format.js";

function Fit({ points }) {
  const map = useMap();
  useEffect(() => {
    if (points.length)
      map.fitBounds(points, { padding: [28, 28], maxZoom: 14 });
  }, [map, points]);
  return null;
}

/**
 * Peta Leaflet titik operasional. Lingkaran = lokasi (ukuran ~ omzet periode).
 * Cincin hijau = gerobak yang sedang aktif (posisi GPS live bila ada, selain itu titik lokasinya).
 */
export default function AdminMap({ locations, carts = [] }) {
  const pts = locations.map((l) => [l.latitude, l.longitude]);
  const max = Math.max(1, ...locations.map((l) => l.total_revenue_idr));
  const live = carts.filter((c) => c.status === "aktif");
  return (
    <div className="h-72 overflow-hidden rounded-2xl ring-1 ring-line sm:h-80">
      <MapContainer
        center={[1.118, 104.005]}
        zoom={12}
        scrollWheelZoom={false}
        className="size-full"
        aria-label="Peta titik operasional Kopi Sewu"
      >
        <TileLayer
          attribution="&copy; OpenStreetMap"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Fit points={pts} />
        {locations.map((l) => (
          <CircleMarker
            key={l.location_id}
            center={[l.latitude, l.longitude]}
            radius={8 + Math.sqrt(l.total_revenue_idr / max) * 14}
            pathOptions={{
              color: "#fff",
              weight: 2,
              fillColor: "#E67E22",
              fillOpacity: 0.85,
            }}
          >
            <Tooltip>
              <b>{l.location_name}</b>
              <br />
              {rupiah(l.total_revenue_idr)} · {ringkas(l.revenue_per_hour_idr)}
              /jam
            </Tooltip>
          </CircleMarker>
        ))}
        {live.map((c) => {
          const pos =
            c.current_latitude != null
              ? [c.current_latitude, c.current_longitude]
              : null;
          const loc =
            pos ?? locations.find((l) => l.location_name === c.location_name);
          const center = Array.isArray(loc)
            ? loc
            : loc
              ? [loc.latitude, loc.longitude]
              : null;
          return center ? (
            <CircleMarker
              key={c.cart_id}
              center={center}
              radius={7}
              pathOptions={{
                color: "#27AE60",
                weight: 3,
                fillColor: "#3E2723",
                fillOpacity: 1,
              }}
            >
              <Tooltip permanent direction="top" offset={[0, -6]}>
                {c.cart_name}
              </Tooltip>
            </CircleMarker>
          ) : null;
        })}
      </MapContainer>
    </div>
  );
}
