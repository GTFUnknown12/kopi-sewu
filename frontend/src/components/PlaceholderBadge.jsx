// Penanda bagian yang masih memakai data contoh karena endpoint DB belum ada (lihat lib/adminData.js).
export default function PlaceholderBadge({ show = true, endpoint }) {
  if (!show) return null;
  return (
    <span
      title={`Menunggu endpoint ${endpoint}`}
      className="shrink-0 rounded-full bg-sand px-2.5 py-1 text-[11px] font-semibold text-muted"
    >
      Data contoh
    </span>
  );
}
