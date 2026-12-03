"use client";

import { useEffect, useState } from "react";

export function use_media_query(query: string): boolean {
  const [matches, set_matches] = useState(false);
  useEffect(() => {
    const list = window.matchMedia(query);
    set_matches(list.matches);
    const on_change = (event: MediaQueryListEvent) => set_matches(event.matches);
    list.addEventListener("change", on_change);
    return () => list.removeEventListener("change", on_change);
  }, [query]);
  return matches;
}
