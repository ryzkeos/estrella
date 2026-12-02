import { format_text } from "@/shared/utils/format_text";

interface QueueLineProps {
  items: { number: string; name?: string }[];
  max?: number;
  empty?: string;
}

export function QueueLine({ items, max = 8, empty = "Nobody in line" }: QueueLineProps) {
  const shown = items.slice(0, max);
  const hidden = items.length - shown.length;
  if (items.length === 0) return <div className="queue_line"><span className="queue_empty">{format_text(empty)}</span></div>;
  return (
    <div className="queue_line" role="list" aria-label="Line from front to rear">
      <span className="queue_end" aria-hidden="true">{format_text("Front")}</span>
      {shown.map((item, index) => (
        <span key={item.number} role="listitem" className={["queue_chip", index === 0 ? "queue_chip_next" : ""].join(" ")} title={item.name}>
          {index === 0 ? <span className="queue_chip_tag">{format_text("Next")}</span> : null}
          {item.number}
        </span>
      ))}
      {hidden > 0 ? <span className="queue_more" role="listitem">+{hidden}</span> : null}
      <span className="queue_end" aria-hidden="true">{format_text("Rear")}</span>
    </div>
  );
}
