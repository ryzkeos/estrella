import styles from "./logo_mark.module.css";

export function LogoMark() {
  return (
    <svg className={styles.mark} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <rect className={styles.bg} width="64" height="64" rx="14" />
      <g className={styles.glyph}>
        <circle className={styles.hub} cx="32" cy="32" r="4" />
        <path d="M32.0 27.0L32.0 15.0 M36.3 29.5L46.7 23.5 M36.3 34.5L46.7 40.5 M32.0 37.0L32.0 49.0 M27.7 34.5L17.3 40.5 M27.7 29.5L17.3 23.5" strokeWidth="3" />
        <path d="M32.0 20.5L27.3 15.3 M32.0 20.5L36.7 15.3 M42.0 26.2L44.1 19.6 M42.0 26.2L48.8 27.7 M42.0 37.8L48.8 36.3 M42.0 37.8L44.1 44.4 M32.0 43.5L36.7 48.7 M32.0 43.5L27.3 48.7 M22.0 37.8L19.9 44.4 M22.0 37.8L15.2 36.3 M22.0 26.2L15.2 27.7 M22.0 26.2L19.9 19.6" strokeWidth="2.4" />
        <circle cx="32.0" cy="10.5" r="3.6" />
        <circle cx="50.6" cy="21.2" r="3.6" />
        <circle cx="50.6" cy="42.8" r="3.6" />
        <circle cx="32.0" cy="53.5" r="3.6" />
        <circle cx="13.4" cy="42.8" r="3.6" />
        <circle cx="13.4" cy="21.2" r="3.6" />
      </g>
    </svg>
  );
}
