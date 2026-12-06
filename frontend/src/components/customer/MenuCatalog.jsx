import React, { useState } from 'react';
import { Search, Sparkles, Info } from 'lucide-react';

const CATEGORIES = ['Semua', 'Kopi Susu', 'Kopi Hitam', 'Non-Kopi'];

export default function MenuCatalog({ menus, onSelectMenu }) {
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredMenus = menus.filter((item) => {
    const matchesCategory =
      selectedCategory === 'Semua' || item.category === selectedCategory;
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.shortDesc.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const formatRupiah = (amount) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(amount);

  return (
    <section id="katalog-menu" className="py-8 sm:py-12 px-4 sm:px-6 max-w-6xl mx-auto scroll-mt-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#D97724]">
            Daftar Racikan & Harga
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#2B1B12] mt-1">
            Menu Kopi Sewu Hari Ini
          </h2>
          <p className="text-sm text-[#6E5D52] mt-1">
            Pemesanan dilakukan langsung di lokasi gerobak kepada barista kami.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#6E5D52] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari menu kopi atau matcha..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#EFE6DC] text-sm text-[#2B1B12] placeholder:text-[#6E5D52]/60 focus:outline-none focus:border-[#D97724]"
          />
        </div>
      </div>

      {/* Filter Kategori */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6">
        {CATEGORIES.map((category) => (
          <button
            key={category}
            onClick={() => setSelectedCategory(category)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              selectedCategory === category
                ? 'bg-[#2B1B12] text-white shadow-sm'
                : 'bg-white text-[#6E5D52] border border-[#EFE6DC] hover:text-[#2B1B12]'
            }`}
          >
            {category}
          </button>
        ))}
      </div>

      {/* Grid Menu */}
      {filteredMenus.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-[#EFE6DC]">
          <p className="text-sm text-[#6E5D52]">
            Menu yang kamu cari tidak ditemukan. Coba kata kunci lain.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filteredMenus.map((item) => (
            <div
              key={item.id}
              onClick={() => onSelectMenu(item)}
              className="group cursor-pointer bg-white rounded-2xl p-5 border border-[#EFE6DC] hover:border-[#D97724]/60 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#F4EDE4] text-[#6E5D52]">
                    {item.category}
                  </span>
                  {item.tag && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#FDF3E7] text-[#D97724]">
                      <Sparkles className="w-3 h-3" /> {item.tag}
                    </span>
                  )}
                </div>

                <h3 className="font-serif text-lg font-bold text-[#2B1B12] group-hover:text-[#D97724] transition-colors">
                  {item.name}
                </h3>
                <p className="text-xs text-[#6E5D52] leading-relaxed mt-1.5">
                  {item.shortDesc}
                </p>
              </div>

              <div className="mt-5 pt-3.5 border-t border-[#F4EDE4] flex items-center justify-between">
                <span className="font-bold text-base text-[#2B1B12]">
                  {formatRupiah(item.price)}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#D97724] group-hover:translate-x-0.5 transition-transform">
                  <Info className="w-3.5 h-3.5" /> Detail Racikan
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}