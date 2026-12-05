"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Banner } from "@/components/common/banner";
import { DataBoundary } from "@/components/common/data_boundary";
import { DetailList } from "@/components/common/detail_list";
import { PosterArt } from "@/components/common/poster_art";
import { Row } from "@/components/common/row";
import { SectionHead } from "@/components/common/section_head";
import { StatusTag } from "@/components/common/status_tag";
import { TabButtons } from "@/components/common/tab_buttons";
import { use_toast } from "@/components/common/toast";
import { SelectionPanel, type SelectedSeat } from "@/components/concert/selection_panel";
import { SlotBoard } from "@/components/concert/slot_board";
import { api, api_data, query_string } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { apply_api_error } from "@/shared/utils/error_utils";
import { format_datetime, format_money, format_number, seat_name } from "@/shared/utils/formatters";
import { use_auth } from "@/state/auth_context";
import type { Board, BoardSlot, ConcertDetail, Order, Paged } from "@/types/api";

export default function ConcertPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const router = useRouter();
  const toast = use_toast();
  const { user } = use_auth();
  const detail = use_async_data((signal) => api_data<ConcertDetail>(`/concerts/${id}`, { signal }), [id]);
  const board = use_async_data((signal) => api_data<Board>(`/concerts/${id}/board`, { signal }), [id, user?.id]);
  const pending = use_async_data(async (signal) => (user ? (await api<Paged<Order>>("/orders" + query_string({ status: "pending", concert_id: id }), { signal })).data[0] ?? null : null), [id, user?.id]);
  const [section_id, set_section_id] = useState<number | null>(null);
  const [selection, set_selection] = useState<SelectedSeat[]>([]);
  const [busy, set_busy] = useState(false);

  const concert = detail.data;
  const sections = board.data?.sections ?? [];
  const section = sections.find((s) => s.id === section_id) ?? sections[0];
  const selected_ids = useMemo(() => new Set(selection.map((seat) => seat.id)), [selection]);
  const on_sale = concert ? concert.status === "published" && new Date(concert.starts_at).getTime() > Date.now() : false;
  const max = concert?.max_per_order ?? 6;

  const add = (slot: BoardSlot): string | null => {
    if (!section) return "Choose A Section";
    if (selection.length >= max) return `You can reserve at most ${max} seats per order`;
    set_selection((list) => [...list, { id: slot.id, label: slot.label, section_id: section.id, section_name: section.name, price_cents: section.price_cents }]);
    return null;
  };

  const pick = (slot: BoardSlot) => {
    if (selected_ids.has(slot.id)) { set_selection((list) => list.filter((item) => item.id !== slot.id)); return; }
    const problem = add(slot);
    if (problem) toast.show("error", problem);
  };

  const best_available = () => {
    const slot = section?.slots.find((item) => item.status === "available" && !selected_ids.has(item.id));
    const problem = slot ? add(slot) : "No seats are available in this section";
    if (problem) toast.show("error", problem);
  };

  const reserve = async () => {
    if (!user) { router.push(`/login?next=/concerts/${id}`); return; }
    set_busy(true);
    try {
      const order = await api_data<Order>(`/concerts/${id}/hold`, { method: "POST", body: { slot_ids: selection.map((seat) => seat.id) } });
      router.push(`/checkout/${order.id}`);
    } catch (error) {
      apply_api_error(error, () => undefined, (message) => toast.show("error", message));
      set_selection([]);
      board.reload();
      detail.reload();
    } finally {
      set_busy(false);
    }
  };

  const section_tabs = (detail.data?.sections ?? []).map((s) => ({ value: String(s.id), label: `${s.name} · ${format_money(s.price_cents)}` }));

  return (
    <DataBoundary status={detail.status} error={detail.error} onRetry={detail.reload} is_empty={!concert} empty_title="Concert Not Found" empty_body="This concert may have been removed." skeleton_lines={6}>
      {concert && (
        <>
          <section className="card concert_hero" aria-label="Concert Details">
            <div className="poster_frame"><PosterArt id={concert.id} title={concert.title} version={concert.poster_version} /></div>
            <div className="concert_info">
              <Row justify="start" wrap>
                <span className="status_tag status_tag_info">{concert.genre}</span>
                {concert.status !== "published" && <StatusTag status={concert.status} />}
              </Row>
              <div><h1>{concert.title}</h1><p className="muted">{concert.artist}</p></div>
              <DetailList items={[["Date", format_datetime(concert.starts_at)], ["Venue", `${concert.venue}, ${concert.city}`], ["Prices", concert.capacity ? `${format_money(concert.min_price_cents)} to ${format_money(concert.max_price_cents)}` : null], ["Seats Per Order", `Up to ${concert.max_per_order}`]]} />
              {concert.description && <p>{concert.description}</p>}
              <p className="muted">{format_number(concert.available)} of {format_number(concert.capacity)} seats available</p>
            </div>
          </section>
          {!on_sale && <Banner kind="warning">{concert.status === "cancelled" ? "This concert was cancelled. Paid tickets were refunded." : concert.status === "draft" ? "This concert is a draft and is not on sale." : "This concert already started, so seats can no longer be reserved."}</Banner>}
          {on_sale && !user && <Banner kind="info"><Link href={`/login?next=/concerts/${id}`}>Log in</Link> or <Link href="/register">register</Link> to reserve seats.</Banner>}
          {on_sale && pending.data && <Banner kind="warning">Your seats are reserved. <Link href={`/checkout/${pending.data.id}`}>Continue to payment</Link></Banner>}
          <section className="card" aria-label="Seat Map">
            <SectionHead title="Select Your Seats" />
            {section_tabs.length > 1 && <TabButtons label="Sections" items={section_tabs} value={String(section?.id ?? "")} onChange={(value) => set_section_id(Number(value))} />}
            <DataBoundary status={board.status} error={board.error} onRetry={board.reload} is_empty={!section} empty_title="No Seats Yet" empty_body="Seating for this concert has not been added." skeleton_lines={5}>
              {section && (
                <>
                  <Row justify="center" wrap>
                    <StatusTag status="available" />
                    <span className="status_tag status_tag_info">Selected</span>
                    <StatusTag status="held" />
                    <StatusTag status="taken" />
                    <StatusTag status="blocked" />
                  </Row>
                  <div className="split_grid">
                    <SlotBoard section={section} selected={selected_ids} mode="buyer" onPick={on_sale ? pick : () => undefined} />
                    {on_sale && <SelectionPanel selection={selection} max_per_order={max} busy={busy} onBestAvailable={best_available} onRemove={(seat_id) => set_selection((list) => list.filter((item) => item.id !== seat_id))} onClear={() => set_selection([])} onReserve={reserve} />}
                  </div>
                </>
              )}
            </DataBoundary>
          </section>
        </>
      )}
    </DataBoundary>
  );
}
