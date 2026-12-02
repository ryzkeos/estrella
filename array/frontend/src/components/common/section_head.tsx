import type { ReactNode } from "react";
import { format_text } from "@/shared/utils/format_text";

export function SectionHead({ title, note }: { title: string; note?: ReactNode }) {
  return (
    <div className="section_head">
      <h2>{format_text(title)}</h2>
      {note && <span className="section_head_note">{note}</span>}
    </div>
  );
}
