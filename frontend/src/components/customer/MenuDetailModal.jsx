import React from 'react';
import { X, CupSoda, CheckCircle2 } from 'lucide-react';

export default function MenuDetailModal({ menu, carts, onClose }) {
  if (!menu) return null;

  const formatRupiah = (amount) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(amount);

  const renderLevelDots = (level) => (
    <div className="flex items-center gap-1.5">
      {[1, 2, 3, 4, 5].map((dot) => (
        <span
          key={dot}
          className={`w-4 h-1.5 rounded-full ${
            dot <= level ? 'bg-[#D97724]' : 'bg-[#EFE6DC]'
          }`}
        />
      ))}
    </div>
  );

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#2B1B12]/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl p-6 sm:p-7 shadow-2xl border border-[#EFE6DC] max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-[#FDF3E7] text-[#D97724]">
              {menu.category}
            </span>
            <h3 className="font-serif text-2xl font-bold text-[#2B1B12] mt-2">
              {menu.name}
            </h3>
            <p className="text-lg font-bold text-[#D97724] mt-0.5">
              {formatRupiah(menu.price)}{' '}
              <span className="text-xs font-normal text-[#6E5D52]">
                • Ukuran {menu.cupSize}
              </span>
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-[#F4EDE4] hover:bg-[#EAE0D5] text-[#2B1B12] transition-colors"
            aria-label="Tutup modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-[#6E5D52] leading-relaxed mt-3">
          {menu.shortDesc}
        </p>

        <div className="grid grid-cols-2 gap-3 mt-5 p-3.5 rounded-2xl bg-[#FBF8F4] border border-[#EFE6DC]">
          <div>
            <span className="text-xs text-[#6E5D52] block mb-1.5">Tingkat Manis</span>
            {renderLevelDots(menu.sweetness)}
          </div>
          <div>
            <span className="text-xs text-[#6E5D52] block mb-1.5">Kadar Kafein</span>
            {renderLevelDots(menu.caffeine)}
          </div>
        </div>

        <div className="mt-5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#2B1B12] mb-2.5">
            Komposisi Racikan
          </h4>
          <ul className="space-y-1.5">
            {menu.ingredients.map((ing, idx) => (
              <li key={idx} className="text-xs text-[#6E5D52] flex items-center gap-2">
                <CupSoda className="w-3.5 h-3.5 text-[#D97724] shrink-0" />
                <span>{ing}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-5 pt-4 border-t border-[#EFE6DC]">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#2B1B12] mb-2.5">
            Tersedia di Gerobak Aktif
          </h4>
          <div className="flex flex-wrap gap-2">
            {menu.availableAt.map((cartId) => {
              const cartInfo = carts.find((c) => c.id === cartId);
              return (
                <span
                  key={cartId}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  {cartInfo ? `${cartInfo.id} (${cartInfo.area})` : cartId}
                </span>
              );
            })}
          </div>
        </div>

        <button
          onClick={onClose}
          className="mt-6 w-full py-3 rounded-xl bg-[#2B1B12] hover:bg-[#3E291D] text-white font-semibold text-sm transition-colors"
        >
          Tutup Informasi
        </button>
      </div>
    </div>
  );
}