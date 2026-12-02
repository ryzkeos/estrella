import { seat_name } from "@/shared/utils/formatters";
import type { BoardSlot } from "@/types/api";

interface SlotCellProps { slot: BoardSlot; selected: boolean; disabled: boolean; onPick: () => void }

function state_of(slot: BoardSlot, selected: boolean): string {
  if (selected) return "selected";
  if (slot.status === "held") return slot.mine ? "mine_held" : "held";
  if (slot.status === "taken") return slot.mine ? "mine_taken" : "taken";
  return slot.status;
}

const STATE_TEXT: Record<string, string> = {
  selected: "selected", available: "available", held: "reserved", mine_held: "reserved for you",
  taken: "sold", mine_taken: "yours", blocked: "unavailable",
};

export function SlotCell({ slot, selected, disabled, onPick }: SlotCellProps) {
  const name = seat_name(slot.label);
  const hint = `Seat ${name}, ${STATE_TEXT[state_of(slot, selected)]}${slot.reason ? `: ${slot.reason}` : ""}`;
  return (
    <button type="button" className={`slot_cell slot_${state_of(slot, selected)}`} disabled={disabled} aria-pressed={selected} aria-label={hint} title={hint} onClick={onPick}>
      {name}
    </button>
  );
}
