export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" role="img" aria-label="Cold Route logo" className="logo-mark">
      <rect width="32" height="32" rx="8" fill="var(--color-primary)" />
      <g stroke="var(--color-primary-text)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M9 21l7-10 7 10" />
      </g>
      <circle cx="9" cy="21" r="2.4" fill="var(--color-primary-text)" />
      <circle cx="16" cy="11" r="2.4" fill="var(--color-primary-text)" />
      <circle cx="23" cy="21" r="2.4" fill="var(--color-route)" />
    </svg>
  );
}
