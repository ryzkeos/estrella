import Link from "next/link";
import { PosterArt } from "@/components/common/poster_art";
import { StatusTag } from "@/components/common/status_tag";
import { format_datetime, format_money, format_number } from "@/shared/utils/formatters";
import type { Concert } from "@/types/api";

export function ConcertCard({ concert }: { concert: Concert }) {
  const sold_out = concert.capacity > 0 && concert.available === 0;
  const past = new Date(concert.starts_at).getTime() < Date.now();
  const used = concert.capacity ? ((concert.taken + concert.held + concert.blocked) / concert.capacity) * 100 : 0;
  return (
    <Link href={`/concerts/${concert.id}`} className="concert_card" aria-label={`${concert.title}, ${concert.artist}`}>
      <div className="concert_card_poster"><PosterArt id={concert.id} title={concert.title} version={concert.poster_version} /></div>
      <div className="concert_card_body">
        <div className="concert_card_tags">
          <span className="status_tag status_tag_info">{concert.genre}</span>
          {concert.status === "cancelled" && <StatusTag status="cancelled" />}
          {concert.status !== "cancelled" && sold_out && <span className="status_tag status_tag_error">Sold Out</span>}
          {concert.status !== "cancelled" && past && <span className="status_tag status_tag_warning">Past</span>}
        </div>
        <h2 className="concert_card_title" title={concert.title}>{concert.title}</h2>
        <p className="muted concert_card_line" title={concert.artist}>{concert.artist}</p>
        <p className="concert_card_line">{format_datetime(concert.starts_at)}</p>
        <p className="muted concert_card_line" title={`${concert.venue}, ${concert.city}`}>{concert.venue}, {concert.city}</p>
        <div className="meter" role="img" aria-label={`${concert.available} of ${concert.capacity} slots free`}>
          <span className="meter_part meter_occupied" style={{ width: `${used}%` }} />
        </div>
        <p className="concert_card_foot">
          <strong>{concert.capacity ? `From ${format_money(concert.min_price_cents)}` : "No slots yet"}</strong>
          <span className="muted">{format_number(concert.available)} Of {format_number(concert.capacity)} Free</span>
        </p>
      </div>
    </Link>
  );
}
