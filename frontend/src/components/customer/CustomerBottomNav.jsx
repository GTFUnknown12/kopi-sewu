import React from 'react';
import { MapPin, Coffee, HelpCircle } from 'lucide-react';
import { smoothScrollTo } from '../../lib/smoothScroll';

export default function CustomerBottomNav() {
  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#EFE6DC] px-6 py-2.5 flex items-center justify-around shadow-[0_-4px_20px_rgba(43,27,18,0.06)]">
      <a
        href="#lokasi-gerobak"
        onClick={(e) => smoothScrollTo(e, 'lokasi-gerobak', 68)}
        className="flex flex-col items-center gap-1 text-xs font-semibold text-[#2B1B12] hover:text-[#D97724] transition-colors"
      >
        <MapPin className="w-5 h-5 text-[#D97724]" />
        <span>Lokasi</span>
      </a>
      <a
        href="#katalog-menu"
        onClick={(e) => smoothScrollTo(e, 'katalog-menu', 68)}
        className="flex flex-col items-center gap-1 text-xs font-semibold text-[#6E5D52] hover:text-[#2B1B12] transition-colors"
      >
        <Coffee className="w-5 h-5" />
        <span>Menu</span>
      </a>
      <a
        href="#cara-jajan"
        onClick={(e) => smoothScrollTo(e, 'cara-jajan', 68)}
        className="flex flex-col items-center gap-1 text-xs font-semibold text-[#6E5D52] hover:text-[#2B1B12] transition-colors"
      >
        <HelpCircle className="w-5 h-5" />
        <span>Cara Jajan</span>
      </a>
    </nav>
  );
}