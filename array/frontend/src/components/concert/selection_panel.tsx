"use client";
import { Button } from "@/components/common/button";
import { Icon } from "@/components/common/icon";
import { Row } from "@/components/common/row";
import { SectionHead } from "@/components/common/section_head";
import { format_money, seat_name } from "@/shared/utils/formatters";

export interface SelectedSeat { id: number; label: string; section_id: number; section_name: string; price_cents: number }

interface SelectionPanelProps {
  selection: SelectedSeat[];
  max_per_order: number;
  busy: boolean;
  onBestAvailable: () => void;
  onRemove: (seat_id: number) => void;
  onClear: () => void;
  onReserve: () => void;
}

export function SelectionPanel({ selection, max_per_order, busy, onBestAvailable, onRemove, onClear, onReserve }: SelectionPanelProps) {
  const total = selection.reduce((sum, seat) => sum + seat.price_cents, 0);
  return (
    <aside className="selection_panel" aria-label="Your Selection">
      <SectionHead title="Your Selection" note={`${selection.length} of ${max_per_order}`} />
      {selection.length === 0 ? <p className="muted">Select seats on the map.</p> : (
        <ul className="plain_list selection_chips">
          {selection.map((seat) => (
            <li key={seat.id} className="selection_chip">
              <span title={seat.section_name}>{seat_name(seat.label)}</span>
              <button type="button" aria-label={`Remove Seat ${seat_name(seat.label)}`} title={`Remove Seat ${seat_name(seat.label)}`} onClick={() => onRemove(seat.id)}><Icon name="close" size={14} /></button>
            </li>
          ))}
        </ul>
      )}
      <div className="total_line"><span>Total</span><span>{format_money(total)}</span></div>
      <Row justify="between" fill>
        <Button onClick={onBestAvailable}>Best Available</Button>
        <Button onClick={onClear} disabled={selection.length === 0}>Clear</Button>
      </Row>
      <Row justify="between" fill>
        <Button variant="primary" loading={busy} disabled={selection.length === 0} onClick={onReserve}>{selection.length ? `Reserve ${selection.length} ${selection.length === 1 ? "Seat" : "Seats"}` : "Reserve Seats"}</Button>
      </Row>
    </aside>
  );
}
