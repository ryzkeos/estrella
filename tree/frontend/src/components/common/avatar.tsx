"use client";

import { useEffect, useState } from "react";
import { avatar_url } from "@/services/api_client";
import { cx } from "@/shared/utils/cx";
import { initials } from "@/shared/utils/formatters";
import styles from "./avatar.module.css";

interface AvatarProps {
  person: { id: number; first_name: string; last_name: string; avatar_version: string | null };
  size?: "small" | "large";
  ring?: boolean;
}

export function Avatar({ person, size = "small", ring = false }: AvatarProps) {
  const [failed, set_failed] = useState(false);
  useEffect(() => set_failed(false), [person.id, person.avatar_version]);
  const show_image = !!person.avatar_version && !failed;
  return (
    <span className={cx(styles.avatar, size === "large" && styles.large, ring && styles.ring)}>
      {show_image ? <img className={styles.image} src={avatar_url(person.id, person.avatar_version as string)} alt="" onError={() => set_failed(true)} /> : initials(person)}
    </span>
  );
}
