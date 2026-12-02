"use client";
import { useState } from "react";
import { Button } from "@/components/common/button";
import { DateTimeField } from "@/components/common/date_time_field";
import { Modal } from "@/components/common/modal";
import { SelectField } from "@/components/common/select_field";
import { TextAreaField } from "@/components/common/text_area_field";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { api_data } from "@/services/api_service";
import { apply_api_error } from "@/shared/utils/error_utils";
import type { ConcertDetail } from "@/types/api";

const STATUS_OPTIONS = [{ value: "draft", label: "Draft" }, { value: "published", label: "Published" }, { value: "cancelled", label: "Cancelled" }];
const pad = (value: number) => String(value).padStart(2, "0");

function to_local(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

interface Props { concert: ConcertDetail | null; onClose: () => void; onSaved: (id: number) => void }

export function ConcertFormModal({ concert, onClose, onSaved }: Props) {
  const toast = use_toast();
  const [title, set_title] = useState(concert?.title ?? "");
  const [artist, set_artist] = useState(concert?.artist ?? "");
  const [genre, set_genre] = useState(concert?.genre ?? "");
  const [venue, set_venue] = useState(concert?.venue ?? "");
  const [city, set_city] = useState(concert?.city ?? "");
  const [starts, set_starts] = useState(concert ? to_local(concert.starts_at) : "");
  const [max, set_max] = useState(String(concert?.max_per_order ?? 6));
  const [status, set_status] = useState<string>(concert?.status ?? "draft");
  const [description, set_description] = useState(concert?.description ?? "");
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [busy, set_busy] = useState(false);

  const save = async () => {
    if (busy) return;
    const next: Record<string, string> = {};
    if (title.trim().length < 2) next.title = "Enter The Title";
    if (artist.trim().length < 2) next.artist = "Enter The Artist";
    if (genre.trim().length < 2) next.genre = "Enter The Genre";
    if (venue.trim().length < 2) next.venue = "Enter The Venue";
    if (city.trim().length < 2) next.city = "Enter The City";
    if (!starts) next.starts_at = "Choose The Date And Time";
    set_errors(next);
    if (Object.keys(next).length) return;
    set_busy(true);
    try {
      const body = { title, artist, genre, venue, city, description, starts_at: new Date(starts).toISOString(), max_per_order: Number(max) || 6, ...(concert ? { status } : {}) };
      const saved = await api_data<ConcertDetail>(concert ? `/concerts/${concert.id}` : "/concerts", { method: concert ? "PATCH" : "POST", body });
      toast.show("success", concert ? "Concert Saved" : "Concert Created");
      onSaved(saved.id);
      onClose();
    } catch (error) {
      apply_api_error(error, set_errors, (message) => toast.show("error", message));
    } finally {
      set_busy(false);
    }
  };

  return (
    <Modal open title={concert ? "Edit Concert" : "New Concert"} onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon="check" loading={busy} onClick={save}>Save Concert</Button></>}>
      <TextField label="Title" value={title} onChange={set_title} error={errors.title} maxLength={120} />
      <div className="form_row">
        <TextField label="Artist" value={artist} onChange={set_artist} error={errors.artist} maxLength={120} />
        <TextField label="Genre" value={genre} onChange={set_genre} error={errors.genre} maxLength={40} />
      </div>
      <div className="form_row">
        <TextField label="Venue" value={venue} onChange={set_venue} error={errors.venue} maxLength={120} />
        <TextField label="City" value={city} onChange={set_city} error={errors.city} maxLength={80} />
      </div>
      <DateTimeField label="Starts" value={starts} onChange={set_starts} error={errors.starts_at} />
      <div className="form_row">
        <TextField label="Slots Per Order" type="number" min={1} max={10} value={max} onChange={set_max} error={errors.max_per_order} />
        {concert && <SelectField label="Status" value={status} onChange={set_status} options={STATUS_OPTIONS} error={errors.status} />}
      </div>
      <TextAreaField label="Description" value={description} onChange={set_description} error={errors.description} maxLength={2000} />
    </Modal>
  );
}
