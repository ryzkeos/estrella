import type { ReactNode } from "react";
import { format_text } from "@/shared/utils/format_text";

export function SectionHead({ title, note, actions }: { title: string; note?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="section_head">
      <h2>{format_text(title)}</h2>
      {note || actions ? <div className="section_head_side">{note ? <span className="muted">{note}</span> : null}{actions}</div> : null}
    </div>
  );
}
