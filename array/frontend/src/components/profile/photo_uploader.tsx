"use client";
import { useRef, useState } from "react";
import { Avatar } from "@/components/common/avatar";
import { IconButton } from "@/components/common/icon_button";

const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_SOURCE_BYTES = 5 * 1024 * 1024;

interface PhotoUploaderProps { name: string; version: string | null; onFile: (file: File) => void; onError: (message: string) => void }

export function PhotoUploader({ name, version, onFile, onError }: PhotoUploaderProps) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, set_dragging] = useState(false);

  const accept = (file: File | undefined) => {
    if (!file) return;
    if (!ACCEPTED_TYPES.includes(file.type)) { onError("Use A PNG, JPEG Or WebP Image"); return; }
    if (file.size > MAX_SOURCE_BYTES) { onError("Use An Image Under 5 MB"); return; }
    onFile(file);
  };

  const on_drop = (event: React.DragEvent) => {
    event.preventDefault();
    set_dragging(false);
    accept(event.dataTransfer.files?.[0]);
  };

  return (
    <div className="photo_uploader">
      <div
        className={`photo_drop ${dragging ? "photo_drop_active" : ""}`}
        onDragEnter={(event) => { event.preventDefault(); set_dragging(true); }}
        onDragOver={(event) => { event.preventDefault(); set_dragging(true); }}
        onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) set_dragging(false); }}
        onDrop={on_drop}
      >
        <span className="photo_frame">
          <Avatar name={name} version={version} size="xl" />
          <IconButton icon="edit" label="Change Photo" className="icon_button_primary photo_edit" onClick={() => input.current?.click()} />
        </span>
      </div>
      <p className={`muted photo_hint ${dragging ? "photo_hint_active" : ""}`}>{dragging ? "Drop To Upload" : "PNG, JPEG or WebP, up to 5 MB."}</p>
      <input ref={input} type="file" accept={ACCEPTED_TYPES.join(",")} tabIndex={-1} aria-hidden="true" onChange={(event) => { accept(event.target.files?.[0]); event.target.value = ""; }} />
    </div>
  );
}
