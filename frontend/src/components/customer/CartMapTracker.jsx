import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { MapPin, Copy, Check, ExternalLink, User, Clock } from 'lucide-react';

function MapFlyToController({ selectedCart }) {
  const map = useMap();

  useEffect(() => {
    if (selectedCart && selectedCart.coords) {
      map.flyTo(selectedCart.coords, 15, { duration: 1.1 });
    }
  }, [selectedCart, map]);

  return null;
}

function createCartIcon(cart, isSelected) {
  const isActive = cart.status === 'aktif';
  const bgColor = isActive ? (isSelected ? '#D97724' : '#2B1B12') : '#9CA3AF';
  const ringStyle = isSelected
    ? 'box-shadow: 0 0 0 5px rgba(217, 119, 36, 0.32), 0 8px 16px rgba(0,0,0,0.25); transform: scale(1.12);'
    : 'box-shadow: 0 4px 12px rgba(0,0,0,0.2);';

  const statusDot = isActive
    ? '<span style="position:absolute;top:-2px;right:-2px;width:10px;height:10px;background:#10B981;border:2px solid #fff;border-radius:9999px;"></span>'
    : '';

  return L.divIcon({
    className: 'kopi-sewu-marker',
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

export default function CartMapTracker({ carts }) {
  const [filterStatus, setFilterStatus] = useState('semua');
  const [selectedCart, setSelectedCart] = useState(carts[0]);
  const [copiedId, setCopiedId] = useState(null);

  const filteredCarts = carts.filter((cart) => {
    if (filterStatus === 'semua') return true;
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
    <section id="lokasi-gerobak" className="py-8 sm:py-12 px-4 sm:px-6 max-w-6xl mx-auto scroll-mt-20">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#D97724]">
            Peta Lokasi Real-Time
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#2B1B12] mt-1">
            Titik Gerobak Mangkal di Batam
          </h2>
          <p className="text-sm text-[#6E5D52] mt-1">
            Pilih gerobak di daftar atau klik pin pada peta OpenStreetMap untuk melihat patokan lokasi.
          </p>
        </div>

        {/* Filter Status */}
        <div className="inline-flex p-1 rounded-xl bg-[#F4EDE4] border border-[#EFE6DC] self-start">
          {[
            { key: 'semua', label: 'Semua' },
            { key: 'aktif', label: 'Sedang Mangkal' },
            { key: 'tutup', label: 'Tutup' },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilterStatus(tab.key)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                filterStatus === tab.key
                  ? 'bg-[#2B1B12] text-white shadow-sm'
                  : 'text-[#6E5D52] hover:text-[#2B1B12]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Peta Leaflet + OpenStreetMap */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-3 border border-[#EFE6DC] shadow-sm">
          <div className="h-[340px] sm:h-[460px] w-full rounded-2xl overflow-hidden relative">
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
                  eventHandlers={{
                    click: () => setSelectedCart(cart),
                  }}
                >
                  <Popup>
                    <div className="min-w-[200px]">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-bold text-[#2B1B12] text-sm">{cart.name}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                            cart.status === 'aktif'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {cart.status === 'aktif' ? 'Mangkal' : 'Tutup'}
                        </span>
                      </div>
                      <p className="text-xs text-[#6E5D52] leading-snug mb-2">
                        {cart.landmark}
                      </p>
                      <div className="text-[11px] text-[#2B1B12] font-medium flex items-center justify-between border-t border-gray-100 pt-1.5">
                        <span>Barista: {cart.barista}</span>
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${cart.coords[0]},${cart.coords[1]}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#D97724] font-semibold hover:underline inline-flex items-center gap-1"
                        >
                          Rute <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>

          <div className="px-2 pt-3 pb-1 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E5D52]">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Pin Aktif Mangkal
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-gray-400" /> Sedang Tutup
              </span>
            </div>
            <span>Klik & geser peta untuk eksplorasi area Batam</span>
          </div>
        </div>

        {/* Daftar Lokasi Gerobak */}
        <div className="lg:col-span-5 space-y-3 max-h-[520px] overflow-y-auto pr-1">
          {filteredCarts.map((cart) => {
            const isSelected = selectedCart?.id === cart.id;
            const isActive = cart.status === 'aktif';

            return (
              <div
                key={cart.id}
                onClick={() => setSelectedCart(cart)}
                className={`cursor-pointer rounded-2xl p-4 border transition-all ${
                  isSelected
                    ? 'bg-white border-[#D97724] ring-2 ring-[#D97724]/20 shadow-md'
                    : 'bg-white border-[#EFE6DC] hover:border-[#2B1B12]/30'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl font-bold text-xs flex items-center justify-center shrink-0 ${
                        isActive
                          ? isSelected
                            ? 'bg-[#D97724] text-white'
                            : 'bg-[#2B1B12] text-white'
                          : 'bg-gray-200 text-gray-600'
                      }`}
                    >
                      {cart.id}
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-[#2B1B12]">{cart.name}</h3>
                      <div className="flex items-center gap-3 text-xs text-[#6E5D52] mt-0.5">
                        <span className="inline-flex items-center gap-1">
                          <User className="w-3.5 h-3.5" /> {cart.barista}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" /> {cart.openHours}
                        </span>
                      </div>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {isActive ? 'Mangkal' : 'Tutup'}
                  </span>
                </div>

                <div className="mt-3 pt-3 border-t border-[#F4EDE4]">
                  <p className="text-xs text-[#6E5D52] leading-relaxed flex items-start gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#D97724] shrink-0 mt-0.5" />
                    <span>{cart.landmark}</span>
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={(e) => handleCopyLandmark(e, cart)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4EDE4] hover:bg-[#EAE0D5] text-[#2B1B12] text-xs font-medium transition-colors"
                  >
                    {copiedId === cart.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700">Patokan Disalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Salin Patokan</span>
                      </>
                    )}
                  </button>

                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${cart.coords[0]},${cart.coords[1]}`}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#D97724] hover:text-[#C26519]"
                  >
                    <span>Buka Google Maps</span>
                    <ExternalLink className="w-3.5 h-3.5" />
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