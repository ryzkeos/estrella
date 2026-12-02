"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { RoleGuard } from "@/components/auth/role_guard";
import { Button } from "@/components/common/button";
import { ConfirmDialog } from "@/components/common/confirm_dialog";
import { DataBoundary } from "@/components/common/data_boundary";
import { IconButton } from "@/components/common/icon_button";
import { Modal } from "@/components/common/modal";
import { PageHead } from "@/components/common/page_head";
import { Row } from "@/components/common/row";
import { SectionHead } from "@/components/common/section_head";
import { StatCard } from "@/components/common/stat_card";
import { StatusTag } from "@/components/common/status_tag";
import { TabButtons } from "@/components/common/tab_buttons";
import { TableWrapper } from "@/components/common/table_wrapper";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { ConcertFormModal } from "@/components/concert/concert_form_modal";
import { PosterUploader } from "@/components/concert/poster_uploader";
import { SectionFormModal } from "@/components/concert/section_form_modal";
import { SlotBoard } from "@/components/concert/slot_board";
import { api_data } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { apply_api_error } from "@/shared/utils/error_utils";
import { format_datetime, format_money, format_number } from "@/shared/utils/formatters";
import type { Board, BoardSlot, ConcertDetail, SectionSummary } from "@/types/api";

function ManageConcert() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const toast = use_toast();
  const detail = use_async_data((signal) => api_data<ConcertDetail>(`/concerts/${id}`, { signal }), [id]);
  const board = use_async_data((signal) => api_data<Board>(`/concerts/${id}/board`, { signal }), [id]);
  const [editing, set_editing] = useState(false);
  const [section_form, set_section_form] = useState<SectionSummary | "new" | null>(null);
  const [delete_target, set_delete_target] = useState<SectionSummary | null>(null);
  const [cancel_open, set_cancel_open] = useState(false);
  const [block_slot, set_block_slot] = useState<BoardSlot | null>(null);
  const [reason, set_reason] = useState("");
  const [section_id, set_section_id] = useState<number | null>(null);
  const [busy, set_busy] = useState(false);
  const concert = detail.data;
  const sections = board.data?.sections ?? [];
  const section = sections.find((s) => s.id === section_id) ?? sections[0];
  const none = useMemo(() => new Set<number>(), []);

  const refresh = () => { detail.reload(); board.reload(); };
  const run = async (work: () => Promise<unknown>, success: string, after?: () => void) => {
    set_busy(true);
    try {
      await work();
      toast.show("success", success);
      after?.();
      refresh();
    } catch (error) {
      apply_api_error(error, () => undefined, (message) => toast.show("error", message));
    } finally {
      set_busy(false);
    }
  };

  const pick = (slot: BoardSlot) => {
    if (slot.status === "blocked") run(() => api_data(`/slots/${slot.id}/status`, { method: "PATCH", body: { status: "available" } }), `Slot ${slot.label} Is Free Again`);
    else { set_reason(""); set_block_slot(slot); }
  };

  const confirm_block = () => run(() => api_data(`/slots/${block_slot!.id}/status`, { method: "PATCH", body: { status: "blocked", reason } }), `Slot ${block_slot!.label} Blocked`, () => set_block_slot(null));
  const set_status = (status: string) => run(() => api_data(`/concerts/${id}`, { method: "PATCH", body: { status } }), status === "published" ? "Concert Published" : status === "cancelled" ? "Concert Cancelled" : "Concert Moved To Draft", () => set_cancel_open(false));
  const remove_section = () => run(() => api_data(`/sections/${delete_target!.id}`, { method: "DELETE" }), "Section Deleted", () => set_delete_target(null));

  return (
    <DataBoundary status={detail.status} error={detail.error} onRetry={detail.reload} is_empty={!concert} empty_title="Concert Not Found" skeleton_lines={6}>
      {concert && (
        <>
          <PageHead title={concert.title} subtitle={`${concert.artist} · ${format_datetime(concert.starts_at)}`} actions={
            <>
              <Button icon="edit" onClick={() => set_editing(true)}>Edit</Button>
              {concert.status !== "published" && concert.status !== "cancelled" && <Button variant="primary" icon="check" loading={busy} disabled={concert.sections.length === 0} onClick={() => set_status("published")}>Publish</Button>}
              {concert.status === "published" && <Button loading={busy} onClick={() => set_status("draft")}>Unpublish</Button>}
              {concert.status !== "cancelled" && <Button variant="danger" onClick={() => set_cancel_open(true)}>Cancel Show</Button>}
              <Link href={`/concerts/${id}`} className="button button_secondary">Public Page</Link>
            </>
          } />
          <Row justify="around" wrap fill className="stat_grid">
            <StatCard label="Status" value={concert.status === "published" ? "On Sale" : concert.status === "draft" ? "Draft" : "Cancelled"} tone={concert.status === "published" ? "success" : "warning"} />
            <StatCard label="Array Length" value={format_number(concert.capacity)} />
            <StatCard label="Free" value={format_number(concert.available)} tone="success" />
            <StatCard label="Held" value={format_number(concert.held)} tone="warning" />
            <StatCard label="Taken" value={format_number(concert.taken)} tone="info" />
            <StatCard label="Blocked" value={format_number(concert.blocked)} tone="error" />
          </Row>
          <Row justify="center" wrap fill className="card_grid">
            <section className="card" aria-label="Poster">
              <SectionHead title="Poster" />
              <PosterUploader concert_id={concert.id} title={concert.title} version={concert.poster_version} onChanged={detail.reload} />
            </section>
            <section className="card card_fill" aria-label="Sections">
              <SectionHead title="Sections" note="Each section is one array" />
              <TableWrapper label="Sections">
                <table className="data_table" style={{ minWidth: "36rem" }}>
                  <thead><tr><th data-align="left">Section</th><th>Rows × Cols</th><th>Length</th><th>Price</th><th>Taken</th><th>Actions</th></tr></thead>
                  <tbody>
                    {concert.sections.map((s) => (
                      <tr key={s.id}>
                        <td data-align="left" title={s.name}>{s.name}</td>
                        <td>{s.rows} × {s.cols}</td>
                        <td>{s.capacity}</td>
                        <td>{format_money(s.price_cents)}</td>
                        <td>{s.taken + s.held}</td>
                        <td><Row justify="center"><IconButton icon="edit" label={`Edit ${s.name}`} onClick={() => set_section_form(s)} /><IconButton icon="trash" danger label={`Delete ${s.name}`} onClick={() => set_delete_target(s)} /></Row></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableWrapper>
              <Row justify="between" fill><Button icon="plus" onClick={() => set_section_form("new")}>Add Section</Button></Row>
            </section>
          </Row>
          <section className="card" aria-label="Slot Manager">
            <SectionHead title="Slot Manager" note="Click a free slot to block it, or a blocked slot to free it" />
            <DataBoundary status={board.status} error={board.error} onRetry={board.reload} is_empty={!section} empty_title="No Sections Yet" empty_body="Add a section to build the first array.">
              {section && (
                <>
                  {sections.length > 1 && <TabButtons label="Sections" items={sections.map((s) => ({ value: String(s.id), label: s.name }))} value={String(section.id)} onChange={(value) => set_section_id(Number(value))} />}
                  <Row justify="center" wrap><StatusTag status="available" /><StatusTag status="held" /><StatusTag status="taken" /><StatusTag status="blocked" /></Row>
                  <SlotBoard section={section} selected={none} highlight_index={null} mode="admin" onPick={pick} />
                </>
              )}
            </DataBoundary>
          </section>
          {editing && <ConcertFormModal concert={concert} onClose={() => set_editing(false)} onSaved={refresh} />}
          {section_form && <SectionFormModal concert_id={id} section={section_form === "new" ? null : section_form} onClose={() => set_section_form(null)} onSaved={refresh} />}
          <ConfirmDialog open={delete_target !== null} title="Delete Section" message={delete_target ? `Delete ${delete_target.name} and its ${delete_target.capacity} slots?` : ""} confirm_label="Delete" danger loading={busy} onConfirm={remove_section} onClose={() => set_delete_target(null)} />
          <ConfirmDialog open={cancel_open} title="Cancel Show" message="Cancel this concert? Every paid order will be refunded and the slots released." confirm_label="Cancel Show" danger loading={busy} onConfirm={() => set_status("cancelled")} onClose={() => set_cancel_open(false)} />
          <Modal open={block_slot !== null} title={block_slot ? `Block Slot ${block_slot.label}` : "Block Slot"} onClose={() => set_block_slot(null)} footer={<><Button onClick={() => set_block_slot(null)}>Cancel</Button><Button variant="primary" icon="lock" loading={busy} onClick={confirm_block}>Block Slot</Button></>}>
            <TextField label="Reason" value={reason} onChange={set_reason} maxLength={160} />
          </Modal>
        </>
      )}
    </DataBoundary>
  );
}

export default function ManageConcertPage() {
  return <RoleGuard roles={["admin"]}><ManageConcert /></RoleGuard>;
}
