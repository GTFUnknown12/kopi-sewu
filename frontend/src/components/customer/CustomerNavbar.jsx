import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Coffee, MapPin, LogIn } from 'lucide-react';
import { smoothScrollTo } from '../../lib/smoothScroll';

const NAV_ITEMS = [
  { id: 'lokasi-gerobak', label: 'Lokasi Mangkal' },
  { id: 'katalog-menu', label: 'Daftar Menu' },
  { id: 'cara-jajan', label: 'Cara Jajan' },
];

export default function CustomerNavbar({ activeCartCount, totalCartCount }) {
  const [activeSection, setActiveSection] = useState('');

  // Deteksi section yang sedang dilihat saat halaman di-scroll
  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY + 140;

      for (const item of NAV_ITEMS) {
        const section = document.getElementById(item.id);
        if (section) {
          const top = section.offsetTop;
          const height = section.offsetHeight;
          if (scrollPosition >= top && scrollPosition < top + height) {
            setActiveSection(item.id);
            return;
          }
        }
      }

      if (window.scrollY < 300) {
        setActiveSection('');
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setActiveSection('');
    window.history.pushState(null, '', window.location.pathname);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FBF8F4]/90 backdrop-blur-md border-b border-[#EFE6DC]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand (klik untuk kembali ke paling atas dengan mulus) */}
        <a href="#" onClick={scrollToTop} className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-[#2B1B12] text-[#FBF8F4] flex items-center justify-center shadow-sm group-hover:bg-[#D97724] transition-colors">
            <Coffee className="w-5 h-5" />
          </div>
          <div>
            <span className="font-serif font-bold text-lg tracking-tight text-[#2B1B12] block leading-none">
              Kopi Sewu
            </span>
            <span className="text-[11px] font-medium text-[#6E5D52] tracking-wide uppercase">
              Batam • Info Pelanggan
            </span>
          </div>
        </a>

        {/* Menu Navigasi Desktop dengan Smooth Scroll & Indikator Aktif */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  setActiveSection(item.id);
                  smoothScrollTo(e, item.id);
                }}
                className={`relative py-1 transition-colors ${
                  isActive
                    ? 'text-[#D97724] font-semibold'
                    : 'text-[#6E5D52] hover:text-[#2B1B12]'
                }`}
              >
                {item.label}
                <span
                  className={`absolute bottom-0 left-0 h-0.5 bg-[#D97724] rounded-full transition-all duration-300 ${
                    isActive ? 'w-full' : 'w-0'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        {/* Status Gerobak & Akses Login Staff */}
        <div className="flex items-center gap-2.5">
          <a
            href="#lokasi-gerobak"
            onClick={(e) => smoothScrollTo(e, 'lokasi-gerobak')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold hover:bg-emerald-100 transition-colors"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <MapPin className="w-3.5 h-3.5 text-emerald-600 hidden sm:inline" />
            <span>
              {activeCartCount}/{totalCartCount} Aktif
            </span>
          </a>

          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#EFE6DC] bg-white hover:bg-[#F4EDE4] text-[#2B1B12] text-xs font-semibold transition-colors"
          >
            <LogIn className="w-3.5 h-3.5 text-[#D97724]" />
            <span className="hidden sm:inline">Portal Staff</span>
          </Link>
        </div>
      </div>
    </header>
  );
}