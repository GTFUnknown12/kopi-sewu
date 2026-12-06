import React from 'react';
import { MapPin, Coffee, Wallet } from 'lucide-react';

const STEPS = [
  {
    icon: MapPin,
    step: '01',
    title: 'Cek Peta Titik Mangkal',
    desc: 'Lihat gerobak Kopi Sewu terdekat yang berstatus Mangkal beserta patokan lokasinya.',
  },
  {
    icon: Coffee,
    step: '02',
    title: 'Datang & Pilih Racikan',
    desc: 'Hampiri gerobak kami dan pesan langsung menu favoritmu ke barista di lokasi.',
  },
  {
    icon: Wallet,
    step: '03',
    title: 'Bayar Tunai atau QRIS',
    desc: 'Transaksi praktis di tempat menggunakan uang tunai maupun scan QRIS.',
  },
];

export default function VisitGuideSection() {
  return (
    <section id="cara-jajan" className="py-10 sm:py-14 px-4 sm:px-6 max-w-6xl mx-auto scroll-mt-20">
      <div className="bg-[#F4EDE4] rounded-3xl p-6 sm:p-10 border border-[#EFE6DC]">
        <div className="max-w-xl mb-8">
          <span className="text-xs font-bold uppercase tracking-wider text-[#D97724]">
            Informasi Pembelian
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#2B1B12] mt-1">
            Cara Jajan di Gerobak Kopi Sewu
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {STEPS.map((item) => {
            const IconComponent = item.icon;
            return (
              <div
                key={item.step}
                className="bg-white rounded-2xl p-5 border border-[#EFE6DC]"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-[#FDF3E7] text-[#D97724] flex items-center justify-center">
                    <IconComponent className="w-5 h-5" />
                  </div>
                  <span className="font-serif font-bold text-xl text-[#DFD3C7]">
                    {item.step}
                  </span>
                </div>
                <h3 className="font-bold text-base text-[#2B1B12] mb-1.5">{item.title}</h3>
                <p className="text-xs text-[#6E5D52] leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}