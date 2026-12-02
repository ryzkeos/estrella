"use client";
import { useState } from "react";
import { Button } from "@/components/common/button";
import { Icon } from "@/components/common/icon";
import { Row } from "@/components/common/row";
import { SectionHead } from "@/components/common/section_head";
import { TextField } from "@/components/common/text_field";
import { format_money, format_number } from "@/shared/utils/formatters";
import type { BoardSection } from "@/types/api";

export interface SelectedSlot { id: number; index: number; label: string; section_id: number; section_name: string; price_cents: number }

interface ArrayPanelProps {
  section: BoardSection;
  selection: SelectedSlot[];
  max_per_order: number;
  taking: boolean;
  onAddIndex: (index: number) => string | null;
  onFirstFree: () => string | null;
  onRemove: (slot_id: number) => void;
  onClear: () => void;
  onTake: () => void;
}

export function ArrayPanel({ section, selection, max_per_order, taking, onAddIndex, onFirstFree, onRemove, onClear, onTake }: ArrayPanelProps) {
  const [text, set_text] = useState("");
  const [error, set_error] = useState("");
  const capacity = section.rows * section.cols;
  const free = section.slots.filter((slot) => slot.status === "available").length;
  const first_free = section.slots.find((slot) => slot.status === "available")?.index;
  const total = selection.reduce((sum, slot) => sum + slot.price_cents, 0);

  const add_index = () => {
    const value = Number(text);
    if (text.trim() === "" || !Number.isInteger(value)) { set_error("Enter A Whole Number"); return; }
    const problem = onAddIndex(value);
    set_error(problem ?? "");
    if (!problem) set_text("");
  };

  const first = () => set_error(onFirstFree() ?? "");

  return (
    <aside className="array_panel" aria-label="Array Controls">
      <SectionHead title={`Array: ${section.name}`} note={format_money(section.price_cents)} />
      <Row justify="around" fill className="array_facts">
        <div className="array_fact"><span>Length</span><strong>{format_number(capacity)}</strong></div>
        <div className="array_fact"><span>Free</span><strong>{format_number(free)}</strong></div>
        <div className="array_fact"><span>First Free</span><strong>{first_free === undefined ? "None" : first_free}</strong></div>
      </Row>
      <p className="muted array_formula">index = row × {section.cols} + column<br />valid indexes: 0 to {capacity - 1}</p>
      <div className="array_ops">
        <Row justify="between" className="array_index_row">
          <TextField compact label="Index" type="number" inputMode="numeric" min={0} max={capacity - 1} value={text} onChange={(value) => { set_text(value); set_error(""); }} error={error || undefined} />
          <Button onClick={add_index} icon="plus">Take Index</Button>
        </Row>
        {error && <p className="field_error" role="alert">{error}</p>}
        <Row justify="between" fill>
          <Button onClick={first}>First Free</Button>
          <Button onClick={onClear} disabled={selection.length === 0}>Clear</Button>
        </Row>
      </div>
      <div className="array_selection" aria-live="polite">
        <p className="muted">Your slots ({selection.length} of {max_per_order})</p>
        {selection.length === 0 ? <p className="muted">Pick slots on the board, or take an index.</p> : (
          <ul className="plain_list array_chips">
            {selection.map((slot) => (
              <li key={slot.id} className="array_chip">
                <span title={`${slot.section_name}, index ${slot.index}`}>{slot.label} <i>[{slot.index}]</i></span>
                <button type="button" aria-label={`Remove Slot ${slot.label}`} title={`Remove Slot ${slot.label}`} onClick={() => onRemove(slot.id)}><Icon name="close" size={14} /></button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Row justify="between" fill>
        <Button variant="primary" icon="lock" loading={taking} disabled={selection.length === 0} onClick={onTake}>
          {selection.length ? `Take ${selection.length} · ${format_money(total)}` : "Take Slots"}
        </Button>
      </Row>
    </aside>
  );
}
