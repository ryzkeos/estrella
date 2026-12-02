import { format_text } from "@/shared/utils/format_text";

export function PositionTrack({ ahead }: { ahead: number }) {
  const dots = Math.min(ahead, 10);
  return (
    <div className="position_track" aria-hidden="true">
      <span className="queue_end">{format_text("Front")}</span>
      {Array.from({ length: dots }, (_, index) => <span key={index} className="position_dot" />)}
      {ahead > dots ? <span className="queue_more">+{ahead - dots}</span> : null}
      <span className="position_you">{format_text("You")}</span>
    </div>
  );
}
