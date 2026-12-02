import type { CSSProperties } from "react";
import type { BoardSection, BoardSlot } from "@/types/api";
import { SlotCell } from "./slot_cell";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function row_name(row: number): string {
  let value = row;
  let name = "";
  do {
    name = LETTERS[value % 26] + name;
    value = Math.floor(value / 26) - 1;
  } while (value >= 0);
  return name;
}

interface SlotBoardProps {
  section: BoardSection;
  selected: Set<number>;
  highlight_index: number | null;
  mode: "buyer" | "admin";
  onPick: (slot: BoardSlot) => void;
}

export function SlotBoard({ section, selected, highlight_index, mode, onPick }: SlotBoardProps) {
  const rows = Array.from({ length: section.rows }, (_, row) => section.slots.filter((slot) => slot.row === row));
  return (
    <div className="board_scroll">
      <div className="board_stage" aria-hidden="true">Stage</div>
      <div className="board_grid" style={{ "--cols": section.cols } as CSSProperties}>
        <div className="board_row" aria-hidden="true">
          <span className="board_corner" />
          {Array.from({ length: section.cols }, (_, col) => <span key={col} className="board_col_label">{col + 1}</span>)}
        </div>
        {rows.map((slots, row) => (
          <div key={row} className="board_row" role="group" aria-label={`Row ${row_name(row)}`}>
            <span className="board_row_label" aria-hidden="true">{row_name(row)}</span>
            {slots.map((slot) => {
              const free = slot.status === "available";
              const clickable = mode === "admin" ? free || slot.status === "blocked" : free;
              return <SlotCell key={slot.id} slot={slot} selected={selected.has(slot.id)} disabled={!clickable} highlighted={highlight_index === slot.index} onPick={() => onPick(slot)} />;
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
