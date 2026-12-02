"use client";
import { useEffect, useState } from "react";
import { avatar_src } from "@/services/api_service";

interface AvatarProps { name: string; version: string | null; size?: "sm" | "lg" | "xl" }

export function Avatar({ name, version, size = "sm" }: AvatarProps) {
  const [failed, set_failed] = useState(false);
  useEffect(() => set_failed(false), [version]);
  const initials = name.split(/\s+/).filter(Boolean).map((part) => part[0]).slice(0, 2).join("").toUpperCase();
  return (
    <span className={`avatar ${size === "lg" ? "avatar_lg" : ""} ${size === "xl" ? "avatar_xl" : ""}`} role="img" aria-label={`${name} Photo`}>
      {version && !failed ? <img className="avatar_img" src={avatar_src(version)} alt="" onError={() => set_failed(true)} /> : <span aria-hidden="true">{initials}</span>}
    </span>
  );
}
