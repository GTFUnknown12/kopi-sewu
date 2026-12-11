import Reveal from "../Reveal.jsx";

export default function SectionHead({
  eyebrow,
  title,
  subtitle,
  right,
  center = false,
}) {
  return (
    <Reveal
      className={`mb-5 flex flex-col gap-4 sm:mb-8 ${
        center
          ? "items-center text-center"
          : "justify-between md:flex-row md:items-end"
      }`}
    >
      <div className="min-w-0">
        <span className="inline-flex items-center gap-2 rounded-full bg-amber-soft px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-amber-deep">
          <span className="size-1.5 rounded-full bg-amber" /> {eyebrow}
        </span>
        <h2 className="mt-3 text-[1.7rem] leading-[1.1] text-espresso sm:text-[2.4rem]">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted sm:text-[15px]">
            {subtitle}
          </p>
        )}
      </div>
      {right}
    </Reveal>
  );
}
