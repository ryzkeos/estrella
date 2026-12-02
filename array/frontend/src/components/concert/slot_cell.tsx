import type { BoardSlot } from "@/types/api";

interface SlotCellProps { slot: BoardSlot; selected: boolean; disabled: boolean; highlighted: boolean; onPick: () => void }

function state_of(slot: BoardSlot, selected: boolean): string {
  if (selected) return "selected";
  if (slot.status === "held") return slot.mine ? "mine_held" : "held";
  if (slot.status === "taken") return slot.mine ? "mine_taken" : "taken";
  return slot.status;
}

const STATE_TEXT: Record<string, string> = {
  selected: "selected", available: "free", held: "held by another buyer", mine_held: "held for you",
  taken: "taken", mine_taken: "yours", blocked: "blocked",
};

export function SlotCell({ slot, selected, disabled, highlighted, onPick }: SlotCellProps) {
  const state = state_of(slot, selected);
  const hint = `Slot ${slot.label}, index ${slot.index}, ${STATE_TEXT[state]}${slot.reason ? `: ${slot.reason}` : ""}`;
  return (
    <button type="button" className={`slot_cell slot_${state} ${highlighted ? "slot_highlight" : ""}`} disabled={disabled} aria-pressed={selected} aria-label={hint} title={hint} onClick={onPick}>
      {slot.index}
    </button>
  );
}
