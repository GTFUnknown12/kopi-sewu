import React from 'react';
import { Clock, MapPin, Tag, Wallet, ArrowDownRight } from 'lucide-react';
import { OPERATIONAL_INFO } from '../../lib/customerData';

export default function HeroSection({ activeCartCount, totalCartCount }) {
  return (
    <section className="pt-6 pb-8 sm:pt-10 sm:pb-12 px-4 sm:px-6 max-w-6xl mx-auto">
      <div className="bg-[#2B1B12] text-[#FBF8F4] rounded-3xl p-6 sm:p-10 lg:p-12 relative overflow-hidden shadow-lg">
        <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-[#D97724]/20 blur-2xl pointer-events-none" />

        <div className="max-w-2xl relative z-10">
          <span className="inline-block px-3 py-1 rounded-full bg-white/10 text-[#FDF3E7] text-xs font-semibold tracking-wider uppercase mb-4">
            Kopi Keliling Kota Batam
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold leading-tight mb-4">
            Setiap cup, cerita baru.
          </h1>
          <p className="text-[#FBF8F4]/80 text-sm sm:text-base leading-relaxed mb-7">
            Cek titik mangkal gerobak Kopi Sewu terdekat secara langsung di peta Batam, lihat
            daftar racikan hari ini, dan langsung mampir ke lokasi barista kami.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href="#lokasi-gerobak"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#D97724] hover:bg-[#C26519] text-white font-semibold text-sm transition-colors shadow-sm"
            >
              <span>Cari Gerobak Terdekat</span>
              <ArrowDownRight className="w-4 h-4" />
            </a>
            <a
              href="#katalog-menu"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-[#FBF8F4] font-semibold text-sm transition-colors"
            >
              <span>Lihat Daftar Menu</span>
            </a>
          </div>
        </div>
      </div>

      {/* Strip Info Operasional */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mt-4">
        <div className="bg-white rounded-2xl p-4 border border-[#EFE6DC] flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#FDF3E7] text-[#D97724] flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-[#6E5D52]">Jam Operasional</p>
            <p className="text-sm font-bold text-[#2B1B12]">{OPERATIONAL_INFO.hours}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#EFE6DC] flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-[#6E5D52]">Status Armada</p>
            <p className="text-sm font-bold text-[#2B1B12]">
              {activeCartCount} dari {totalCartCount} Aktif
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#EFE6DC] flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#FDF3E7] text-[#D97724] flex items-center justify-center shrink-0">
            <Tag className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-[#6E5D52]">Harga Bersahabat</p>
            <p className="text-sm font-bold text-[#2B1B12]">{OPERATIONAL_INFO.priceRange}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#EFE6DC] flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#F4EDE4] text-[#2B1B12] flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-[#6E5D52]">Bayar di Gerobak</p>
            <p className="text-sm font-bold text-[#2B1B12]">{OPERATIONAL_INFO.paymentMethods}</p>
          </div>
        </div>
      </div>
    </section>
  );
}