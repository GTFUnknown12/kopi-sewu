import React from 'react';
import CustomerNavbar from '../components/customer/CustomerNavbar';
import CustomerBottomNav from '../components/customer/CustomerBottomNav';

export default function CustomerLayout({ children, activeCartCount, totalCartCount }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#FBF8F4] text-[#2B1B12] pb-16 md:pb-0">
      <CustomerNavbar
        activeCartCount={activeCartCount}
        totalCartCount={totalCartCount}
      />

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[#EFE6DC] bg-white py-6 px-4 text-center text-xs text-[#6E5D52]">
        <p className="font-serif font-bold text-[#2B1B12] text-sm mb-1">
          Kopi Sewu Batam
        </p>
        <p>Setiap cup, cerita baru. • Informasi lokasi diperbarui langsung oleh barista.</p>
      </footer>

      <CustomerBottomNav />
    </div>
  );
}