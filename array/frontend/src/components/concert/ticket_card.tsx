import { QrCode } from "@/components/common/qr_code";
import { StatusTag } from "@/components/common/status_tag";
import { format_datetime } from "@/shared/utils/formatters";
import type { Ticket } from "@/types/api";

export function TicketCard({ ticket }: { ticket: Ticket }) {
  const active = ticket.status !== "cancelled";
  return (
    <article className="ticket_card" aria-label={`Ticket ${ticket.ticket_code}`}>
      <div className="ticket_card_info">
        <StatusTag status={ticket.status} />
        <h2 title={ticket.concert_title} className="concert_card_title">{ticket.concert_title}</h2>
        <p className="muted">{ticket.artist}</p>
        <p>{format_datetime(ticket.starts_at)}</p>
        <p className="muted" title={`${ticket.venue}, ${ticket.city}`}>{ticket.venue}, {ticket.city}</p>
        <p><strong>{ticket.section_name}</strong> · Slot {ticket.label} · Index {ticket.slot_index}</p>
        <p className="ticket_code">{ticket.ticket_code}</p>
      </div>
      {active && <QrCode value={ticket.ticket_code} label={`QR code for ticket ${ticket.ticket_code}`} />}
    </article>
  );
}
