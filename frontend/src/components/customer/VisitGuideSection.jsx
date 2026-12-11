import Icon from "../Icon.jsx";
import SectionHead from "./SectionHead.jsx";
import Reveal from "../Reveal.jsx";

const STEPS = [
  {
    icon: "pin",
    title: "Cek peta titik mangkal",
    desc: "Lihat gerobak terdekat yang berstatus Mangkal beserta patokan lokasinya.",
  },
  {
    icon: "coffee",
    title: "Datang & pilih racikan",
    desc: "Hampiri gerobak dan pesan menu favoritmu langsung ke barista.",
  },
  {
    icon: "wallet",
    title: "Bayar tunai atau QRIS",
    desc: "Transaksi praktis di tempat, pakai uang tunai maupun scan QRIS.",
  },
];

export default function VisitGuideSection() {
  return (
    <section
      id="cara-jajan"
      className="mx-auto max-w-[1120px] scroll-mt-24 px-3 pb-10 pt-6 xs:px-4 sm:px-6 sm:pb-14"
    >
      <div className="rounded-[2rem] bg-white p-6 shadow-card sm:p-10">
        <SectionHead
          center
          eyebrow="Informasi Pembelian"
          title="Tiga langkah, langsung ngopi"
        />
        <div className="relative grid gap-8 md:grid-cols-3 md:gap-6">
          <div className="absolute left-[16.6%] right-[16.6%] top-7 hidden border-t-2 border-dashed border-line md:block" />
          {STEPS.map((s, i) => (
            <Reveal
              key={s.title}
              delay={i * 110}
              className="relative flex items-start gap-4 text-left md:flex-col md:items-center md:text-center"
            >
              <span className="bg-gradient-amber relative grid size-14 shrink-0 place-items-center rounded-2xl text-white shadow-cta">
                <Icon name={s.icon} size={24} />
                <span className="absolute -right-2 -top-2 grid size-6 place-items-center rounded-full bg-espresso text-[11px] font-extrabold text-cream ring-2 ring-white">
                  {i + 1}
                </span>
              </span>
              <div>
                <h3 className="text-lg text-espresso">{s.title}</h3>
                <p className="mt-1 max-w-[16rem] text-sm leading-relaxed text-muted md:mx-auto">
                  {s.desc}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
