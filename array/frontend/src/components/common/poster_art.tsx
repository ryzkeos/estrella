"use client";
import { useEffect, useState } from "react";
import { poster_src } from "@/services/api_service";
import { Icon } from "./icon";

const TONES = ["info", "success", "warning", "accent"] as const;

interface PosterArtProps { id: number; title: string; version: string | null }

export function PosterArt({ id, title, version }: PosterArtProps) {
  const [failed, set_failed] = useState(false);
  useEffect(() => set_failed(false), [version]);
  if (version && !failed) {
    return <img className="poster_img" src={poster_src(id, version)} alt={`${title} Poster`} onError={() => set_failed(true)} />;
  }
  const initials = title.split(/\s+/).filter(Boolean).map((word) => word[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div className={`poster_art poster_art_${TONES[id % TONES.length]}`} role="img" aria-label={`${title} Poster`}>
      <Icon name="music" size={36} />
      <strong>{initials}</strong>
    </div>
  );
}
