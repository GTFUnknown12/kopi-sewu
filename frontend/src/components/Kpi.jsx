export default function Kpi({
  label,
  value,
  hint,
  hintClass = "text-emerald",
  badge,
  children,
}) {
  return (
    <div className="rounded-[20px] bg-white p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs text-muted">{label}</p>
        {badge}
      </div>
      <p className="mt-2 whitespace-nowrap font-display text-xl text-espresso sm:text-2xl">
        {value}
      </p>
      {children}
      {hint && <p className={`mt-1 text-[11px] ${hintClass}`}>{hint}</p>}
    </div>
  );
}
