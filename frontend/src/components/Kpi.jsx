import Icon from "./Icon.jsx";
import Reveal from "./Reveal.jsx";

export default function Kpi({
  label,
  value,
  hint,
  hintClass = "text-emerald",
  badge,
  children,
  icon,
  accent = false,
  reveal = true,
  revealDelay = 0,
}) {
  const card = (
    <div
      className={`min-w-0 rounded-2xl p-4 shadow-card ${accent ? "bg-gradient-espresso text-cream" : "bg-white"}`}
    >
      <div className="flex items-start justify-between gap-2">
        <p
          className={`text-xs font-semibold ${accent ? "text-espresso-muted" : "text-muted"}`}
        >
          {label}
        </p>
        {badge ??
          (icon && (
            <span
              className={`grid size-8 shrink-0 place-items-center rounded-lg ${accent ? "bg-espresso-raised text-amber" : "bg-amber-soft text-amber-deep"}`}
            >
              <Icon name={icon} size={16} />
            </span>
          ))}
      </div>
      <p
        className={`mt-1.5 truncate font-display text-xl sm:text-2xl ${accent ? "text-cream" : "text-espresso"}`}
      >
        {value}
      </p>
      {children}
      {hint && (
        <p
          className={`mt-1 text-[11px] font-semibold ${accent ? "text-emerald" : hintClass}`}
        >
          {hint}
        </p>
      )}
    </div>
  );

  return reveal ? (
    <Reveal repeat delay={revealDelay} className="min-w-0">
      {card}
    </Reveal>
  ) : (
    card
  );
}
