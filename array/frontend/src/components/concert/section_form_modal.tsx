"use client";
import { useState } from "react";
import { Button } from "@/components/common/button";
import { Modal } from "@/components/common/modal";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { api_data } from "@/services/api_service";
import { apply_api_error } from "@/shared/utils/error_utils";
import { cents_to_input, format_number, money_to_cents } from "@/shared/utils/formatters";
import type { SectionSummary } from "@/types/api";

interface Props { concert_id: number; section: SectionSummary | null; onClose: () => void; onSaved: () => void }

export function SectionFormModal({ concert_id, section, onClose, onSaved }: Props) {
  const toast = use_toast();
  const [name, set_name] = useState(section?.name ?? "");
  const [rows, set_rows] = useState(String(section?.rows ?? 5));
  const [cols, set_cols] = useState(String(section?.cols ?? 8));
  const [price, set_price] = useState(section ? cents_to_input(section.price_cents) : "");
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [busy, set_busy] = useState(false);
  const length = (Number(rows) || 0) * (Number(cols) || 0);

  const save = async () => {
    if (busy) return;
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = "Enter The Section Name";
    if (!Number.isInteger(Number(rows)) || Number(rows) < 1 || Number(rows) > 40) next.rows = "Use 1 To 40 Rows";
    if (!Number.isInteger(Number(cols)) || Number(cols) < 1 || Number(cols) > 40) next.cols = "Use 1 To 40 Columns";
    if (price === "" || !Number.isFinite(money_to_cents(price)) || money_to_cents(price) < 0) next.price_cents = "Enter The Price";
    set_errors(next);
    if (Object.keys(next).length) return;
    set_busy(true);
    try {
      const body = { name, rows: Number(rows), cols: Number(cols), price_cents: money_to_cents(price) };
      await api_data(section ? `/sections/${section.id}` : `/concerts/${concert_id}/sections`, { method: section ? "PATCH" : "POST", body });
      toast.show("success", section ? "Section Saved" : "Section Added");
      onSaved();
      onClose();
    } catch (error) {
      apply_api_error(error, set_errors, (message) => toast.show("error", message));
    } finally {
      set_busy(false);
    }
  };

  return (
    <Modal open title={section ? `Edit ${section.name}` : "Add Section"} onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon="check" loading={busy} onClick={save}>Save Section</Button></>}>
      <TextField label="Section Name" value={name} onChange={set_name} error={errors.name} maxLength={40} />
      <div className="form_row">
        <TextField label="Rows" type="number" min={1} max={40} value={rows} onChange={set_rows} error={errors.rows} />
        <TextField label="Columns" type="number" min={1} max={40} value={cols} onChange={set_cols} error={errors.cols} />
      </div>
      <TextField label="Price Per Slot (PHP)" type="number" step="0.01" min={0} value={price} onChange={set_price} error={errors.price_cents} />
      <p className="muted array_formula">Array length = rows × columns = {format_number(length)} slots, indexes 0 to {Math.max(length - 1, 0)}</p>
    </Modal>
  );
}
