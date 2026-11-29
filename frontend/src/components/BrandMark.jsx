// Logo.jsx lama sengaja tidak saya ubah karena dipakai halaman admin.
export default function BrandMark({ size = 44, className = "" }) {
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      role="img"
      aria-label="Logo Kopi Sewu"
      className={`shrink-0 ${className}`}
    >
      <rect width="48" height="48" rx="14" fill="#3E2723" />
      <path
        d="M19.5 8.5c-2.2 2.4 2.2 4 0 6.6M25.5 8.5c-2.2 2.4 2.2 4 0 6.6"
        stroke="#E67E22"
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M11 18.5h23v8.5a9.5 9.5 0 0 1-9.5 9.5h-4A9.5 9.5 0 0 1 11 27v-8.5z"
        fill="#FAF6F0"
      />
      <path
        d="M34 21h2.2a4 4 0 0 1 0 8H33.5"
        stroke="#FAF6F0"
        strokeWidth="2.6"
        fill="none"
      />
      <path
        d="M16 23.5h13"
        stroke="#E67E22"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <rect x="9" y="38.5" width="27" height="2.6" rx="1.3" fill="#E67E22" />
    </svg>
  );
}
