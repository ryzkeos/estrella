import { Icon } from "@/components/common/icon";
import { Logo } from "@/components/common/logo";

const ROWS = 7;
const COLS = 10;
const SEAT = 34;
const GAP = 8;
const LEFT = (560 - (COLS * SEAT + (COLS - 1) * GAP)) / 2;
const TOP = 132;
const LIVE = new Set([12, 23, 34, 45, 56, 17, 28, 41]);

const FEATURES = [
  { icon: "seat", text: "Take a slot by clicking it, typing its index or taking the first free one" },
  { icon: "timer", text: "Your slots stay held for ten minutes while you pay" },
  { icon: "scan", text: "A QR ticket for each slot, checked at the door" },
] as const;

function is_taken(index: number): boolean {
  return (index * 7 + 3) % 5 === 0 && !LIVE.has(index);
}

export function LoginVisual() {
  return (
    <aside className="login_visual" aria-hidden="true">
      <Logo size={52} className="login_logo" />
      <svg className="visual_art" viewBox="0 0 560 480" role="presentation" focusable="false">
        <polygon className="stage_beam" points="150,40 90,128 250,128" />
        <polygon className="stage_beam" points="410,40 310,128 470,128" />
        <rect className="stage_floor" x="90" y="14" width="380" height="34" rx="10" />
        <text className="stage_text" x="280" y="37" textAnchor="middle">STAGE</text>
        {Array.from({ length: ROWS * COLS }, (_, index) => {
          const row = Math.floor(index / COLS);
          const col = index % COLS;
          const x = LEFT + col * (SEAT + GAP);
          const y = TOP + row * (SEAT + GAP);
          const live = LIVE.has(index);
          const taken = is_taken(index);
          const delay = `${(index % 8) * 1.1}s`;
          return (
            <g key={index}>
              <rect className={live ? "seat seat_live" : taken ? "seat seat_taken" : "seat"} style={live ? { animationDelay: delay } : undefined} x={x} y={y} width={SEAT} height={SEAT} rx="9" />
              <text className={taken ? "seat_index seat_index_on" : "seat_index"} x={x + SEAT / 2} y={y + SEAT / 2 + 4} textAnchor="middle">{index}</text>
            </g>
          );
        })}
      </svg>
      <div className="login_pitch">
        <h2>Every seat is a slot in an array.</h2>
        <ul className="plain_list login_features">
          {FEATURES.map((feature) => (
            <li key={feature.icon}><span className="login_feature_icon"><Icon name={feature.icon} size={18} /></span>{feature.text}</li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
