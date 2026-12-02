"use client";
import { useRef, useState } from "react";
import { Button } from "@/components/common/button";
import { PosterArt } from "@/components/common/poster_art";
import { Row } from "@/components/common/row";
import { use_toast } from "@/components/common/toast";
import { api_data } from "@/services/api_service";
import { apply_api_error } from "@/shared/utils/error_utils";
import { IMAGE_TYPES, MAX_SOURCE_BYTES, file_to_cover_data_url } from "@/shared/utils/image_utils";

interface PosterUploaderProps { concert_id: number; title: string; version: string | null; onChanged: () => void }

export function PosterUploader({ concert_id, title, version, onChanged }: PosterUploaderProps) {
  const toast = use_toast();
  const input = useRef<HTMLInputElement>(null);
  const [busy, set_busy] = useState(false);

  const choose = async (file: File | undefined) => {
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) { toast.show("error", "Use A PNG, JPEG Or WebP Image"); return; }
    if (file.size > MAX_SOURCE_BYTES) { toast.show("error", "Use An Image Under 8 MB"); return; }
    set_busy(true);
    try {
      const image = await file_to_cover_data_url(file, 600, 800);
      await api_data(`/concerts/${concert_id}/poster`, { method: "PUT", body: { image } });
      toast.show("success", "Poster Updated");
      onChanged();
    } catch (error) {
      apply_api_error(error, () => undefined, (message) => toast.show("error", message));
    } finally {
      set_busy(false);
    }
  };

  const remove = async () => {
    set_busy(true);
    try {
      await api_data(`/concerts/${concert_id}/poster`, { method: "DELETE" });
      toast.show("success", "Poster Removed");
      onChanged();
    } catch (error) {
      apply_api_error(error, () => undefined, (message) => toast.show("error", message));
    } finally {
      set_busy(false);
    }
  };

  return (
    <div className="poster_uploader">
      <div className="poster_frame"><PosterArt id={concert_id} title={title} version={version} /></div>
      <Row justify="between" fill>
        <Button icon="upload" variant="primary" loading={busy} onClick={() => input.current?.click()}>Upload</Button>
        <Button icon="trash" disabled={!version || busy} onClick={remove}>Remove</Button>
      </Row>
      <p className="muted photo_hint">PNG, JPEG or WebP. It is cropped to 3 by 4.</p>
      <input ref={input} type="file" accept={IMAGE_TYPES.join(",")} tabIndex={-1} aria-hidden="true" onChange={(event) => { choose(event.target.files?.[0]); event.target.value = ""; }} />
    </div>
  );
}
