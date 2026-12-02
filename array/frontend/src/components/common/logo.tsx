import { APP_NAME } from "@/config/app_config";

interface LogoProps { size?: number; name?: boolean; className?: string }

const POSITIONS = [10, 20.5, 31] as const;
const TAKEN = new Set([1, 4, 8]);

export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg className="logo_mark" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <rect className="logo_bg" width="48" height="48" rx="12" />
      {POSITIONS.flatMap((y, row) => POSITIONS.map((x, col) => {
        const index = row * 3 + col;
        return <rect key={index} className={TAKEN.has(index) ? "logo_cell logo_cell_on" : "logo_cell"} x={x} y={y} width="7" height="7" rx="2" />;
      }))}
    </svg>
  );
}

export function Logo({ size = 32, name = true, className }: LogoProps) {
  const [first, ...rest] = APP_NAME.split(" ");
  return (
    <span className={`logo ${className ?? ""}`}>
      <LogoMark size={size} />
      {name && <span className="logo_name">{first} <span className="logo_accent">{rest.join(" ")}</span></span>}
    </span>
  );
}
