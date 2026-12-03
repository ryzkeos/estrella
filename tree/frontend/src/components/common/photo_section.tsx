"use client";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { to_api_error } from "@/services/api_client";
import { auth_service } from "@/services/auth_service";
import { PhotoError, square_jpeg } from "@/shared/utils/image_resize";
import { format_text } from "@/shared/utils/format_text";
import { use_auth } from "@/state/auth_context";
import { Avatar } from "./avatar";
import { Button } from "./button";
import { Card } from "./card";
import { Icon } from "./icon";
import { Marquee } from "./marquee";
import { Row } from "./row";
import { SectionHead } from "./section_head";
import { use_toast } from "./toast";
import styles from "./photo_section.module.css";

export function PhotoSection() {
  const { user, set_user } = use_auth();
  const { notify } = use_toast();
  const input = useRef<HTMLInputElement>(null);
  const [busy, set_busy] = useState<"upload" | "remove" | null>(null);
  const [drag, set_drag] = useState(false);
  const [error, set_error] = useState("");

  if (!user) return null;
  const has_photo = !!user.avatar_version;

  async function choose(file: File | undefined) {
    if (!file || busy) return;
    set_error("");
    set_busy("upload");
    try {
      const photo = await square_jpeg(file);
      const result = await auth_service.upload_avatar(photo);
      set_user(result.user);
      notify("Photo saved.", "success");
    } catch (caught) {
      set_error(caught instanceof PhotoError ? caught.message : to_api_error(caught).message);
    } finally {
      set_busy(null);
    }
  }

  async function on_remove() {
    set_error("");
    set_busy("remove");
    try {
      const result = await auth_service.remove_avatar();
      set_user(result.user);
      notify("Photo removed.", "success");
    } catch (caught) {
      set_error(to_api_error(caught).message);
    } finally {
      set_busy(null);
    }
  }

  function on_pick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    void choose(file);
  }

  function on_drop(event: DragEvent) {
    event.preventDefault();
    set_drag(false);
    void choose(event.dataTransfer.files?.[0]);
  }

  return (
    <Card>
      <div className={styles.section}>
        <SectionHead title="Profile Photo" />
        <div
          className={styles.drop}
          data-drag={drag}
          data-busy={busy === "upload"}
          onClick={() => input.current?.click()}
          onDragOver={(event) => {
            event.preventDefault();
            set_drag(true);
          }}
          onDragLeave={() => set_drag(false)}
          onDrop={on_drop}
        >
          <span className={styles.avatar_wrap}>
            <Avatar person={user} size="large" ring />
            {busy === "upload" ? <span className={styles.spinner} role="status" aria-label="Uploading" /> : null}
            <span className={styles.badge}>
              <Icon name="camera" size={16} />
            </span>
          </span>
          <span className={styles.title}>{format_text(has_photo ? "Change Your Photo" : "Add Your Photo")}</span>
          <span className={styles.hint}>
            <Marquee text={format_text("Drag and drop or click to upload")} />
          </span>
          <span className={styles.hint}>
            <Marquee text={format_text("Any photo works and is cropped to a square")} />
          </span>
        </div>
        <Row>
          <Button variant="primary" icon="camera" loading={busy === "upload"} disabled={busy !== null} onClick={() => input.current?.click()}>
            {has_photo ? "Replace Photo" : "Choose Photo"}
          </Button>
          {has_photo ? (
            <Button variant="danger" icon="trash" loading={busy === "remove"} disabled={busy !== null} onClick={on_remove}>
              Remove Photo
            </Button>
          ) : null}
        </Row>
        <p className={styles.error} role="alert">
          {error ? format_text(error) : null}
        </p>
      </div>
      <input ref={input} type="file" accept="image/*" onChange={on_pick} tabIndex={-1} aria-hidden="true" />
    </Card>
  );
}
