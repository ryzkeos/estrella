import { useId } from "react";

export function Logo({ size = 36 }: { size?: number }) {
  const id = useId();
  return (
    <svg className="logo_mark" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4fe0cb" />
          <stop offset="1" stopColor="#0e8f7e" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${id})`} />
      <path d="M12 26L32 12l20 14z" fill="#fff" />
      <rect x="16" y="29" width="5" height="14" rx="1" fill="#fff" />
      <rect x="25" y="29" width="5" height="14" rx="1" fill="#fff" />
      <rect x="34" y="29" width="5" height="14" rx="1" fill="#fff" />
      <rect x="43" y="29" width="5" height="14" rx="1" fill="#fff" />
      <rect x="12" y="45" width="40" height="4" rx="2" fill="#fff" />
      <circle cx="22" cy="56" r="2.6" fill="#fff" />
      <circle cx="32" cy="56" r="2.6" fill="#fff" fillOpacity="0.7" />
      <circle cx="42" cy="56" r="2.6" fill="#fff" fillOpacity="0.4" />
    </svg>
  );
}
