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
import { StatCard } from "@/components/common/stat_card";
import { StatusTag } from "@/components/common/status_tag";
import { TabButtons } from "@/components/common/tab_buttons";
import { use_toast } from "@/components/common/toast";
import { ArrayPanel, type SelectedSlot } from "@/components/concert/array_panel";
import { SlotBoard } from "@/components/concert/slot_board";
import { api, api_data, query_string } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { apply_api_error } from "@/shared/utils/error_utils";
import { format_datetime, format_money, format_number } from "@/shared/utils/formatters";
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
  const [selection, set_selection] = useState<SelectedSlot[]>([]);
  const [highlight, set_highlight] = useState<number | null>(null);
  const [taking, set_taking] = useState(false);

  const concert = detail.data;
  const sections = board.data?.sections ?? [];
  const section = sections.find((s) => s.id === section_id) ?? sections[0];
  const selected_ids = useMemo(() => new Set(selection.map((slot) => slot.id)), [selection]);
  const on_sale = concert ? concert.status === "published" && new Date(concert.starts_at).getTime() > Date.now() : false;
  const max = concert?.max_per_order ?? 6;

  const add = (slot: BoardSlot): string | null => {
    if (!section) return "Choose A Section";
    if (selection.length >= max) return `You can take at most ${max} slots per order`;
    if (selected_ids.has(slot.id)) return `Slot ${slot.label} is already in your list`;
    set_selection((list) => [...list, { id: slot.id, index: slot.index, label: slot.label, section_id: section.id, section_name: section.name, price_cents: section.price_cents }]);
    set_highlight(slot.index);
    return null;
  };

  const pick = (slot: BoardSlot) => {
    if (selected_ids.has(slot.id)) { set_selection((list) => list.filter((item) => item.id !== slot.id)); return; }
    const problem = add(slot);
    if (problem) toast.show("error", problem);
  };

  const add_index = (index: number): string | null => {
    if (!section) return "Choose A Section";
    const capacity = section.rows * section.cols;
    if (index < 0 || index >= capacity) return `Index ${index} is out of bounds. Use 0 to ${capacity - 1}`;
    const slot = section.slots[index];
    if (slot.status !== "available") return `Slot ${slot.label} at index ${index} is not free`;
    return add(slot);
  };

  const first_free = (): string | null => {
    if (!section) return "Choose A Section";
    const slot = section.slots.find((item) => item.status === "available" && !selected_ids.has(item.id));
    return slot ? add(slot) : `${section.name} has no free slot left`;
  };

  const take = async () => {
    if (!user) { router.push(`/login?next=/concerts/${id}`); return; }
    set_taking(true);
    try {
      const order = await api_data<Order>(`/concerts/${id}/hold`, { method: "POST", body: { slot_ids: selection.map((slot) => slot.id) } });
      router.push(`/checkout/${order.id}`);
    } catch (error) {
      apply_api_error(error, () => undefined, (message) => toast.show("error", message));
      set_selection([]);
      board.reload();
      detail.reload();
    } finally {
      set_taking(false);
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
              <DetailList items={[["Date", format_datetime(concert.starts_at)], ["Venue", `${concert.venue}, ${concert.city}`], ["Prices", concert.capacity ? `${format_money(concert.min_price_cents)} to ${format_money(concert.max_price_cents)}` : null], ["Per Order", `Up to ${concert.max_per_order} slots`]]} />
              {concert.description && <p>{concert.description}</p>}
              <Row justify="around" wrap fill className="stat_grid">
                <StatCard label="Array Length" value={format_number(concert.capacity)} />
                <StatCard label="Free" value={format_number(concert.available)} tone="success" />
                <StatCard label="Taken" value={format_number(concert.taken + concert.held)} tone="info" />
              </Row>
            </div>
          </section>
          {!on_sale && <Banner kind="warning">{concert.status === "cancelled" ? "This concert was cancelled. Paid tickets were refunded." : concert.status === "draft" ? "This concert is a draft and is not on sale." : "This concert already started, so slots can no longer be taken."}</Banner>}
          {on_sale && !user && <Banner kind="info">You can look around freely. <Link href={`/login?next=/concerts/${id}`}>Log in</Link> or <Link href="/register">register</Link> when you are ready to take slots.</Banner>}
          {on_sale && pending.data && <Banner kind="warning">You hold {pending.data.slot_count} slots for this concert. <Link href={`/checkout/${pending.data.id}`}>Continue to payment</Link></Banner>}
          <section className="card" aria-label="Choose Your Slots">
            <SectionHead title="Choose Your Slots" note="Each seat is an index in the array" />
            {section_tabs.length > 1 && <TabButtons label="Sections" items={section_tabs} value={String(section?.id ?? "")} onChange={(value) => { set_section_id(Number(value)); set_highlight(null); }} />}
            <DataBoundary status={board.status} error={board.error} onRetry={board.reload} is_empty={!section} empty_title="No Slots Yet" empty_body="The organizer has not added sections to this concert." skeleton_lines={5}>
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
                    <SlotBoard section={section} selected={selected_ids} highlight_index={highlight} mode="buyer" onPick={on_sale ? pick : () => undefined} />
                    {on_sale && <ArrayPanel section={section} selection={selection} max_per_order={max} taking={taking} onAddIndex={add_index} onFirstFree={first_free} onRemove={(slot_id) => set_selection((list) => list.filter((item) => item.id !== slot_id))} onClear={() => { set_selection([]); set_highlight(null); }} onTake={take} />}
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
