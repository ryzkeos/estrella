"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { SELECTION_LIMIT } from "@/config/constants";
import { use_tree } from "./tree_context";

const STORAGE_KEY = "fp_selection";

interface SelectionValue {
  ids: number[];
  has: (id: number) => boolean;
  add: (id: number) => boolean;
  remove: (id: number) => void;
  toggle: (id: number) => boolean;
  clear: () => void;
  replace: (ids: number[]) => void;
}

const SelectionContext = createContext<SelectionValue | null>(null);

export function SelectionProvider({ children }: { children: ReactNode }) {
  const { index } = use_tree();
  const [ids, set_ids] = useState<number[]>([]);
  const [ready, set_ready] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) set_ids(parsed.filter((item): item is number => Number.isInteger(item)).slice(0, SELECTION_LIMIT));
    } catch {
      set_ids([]);
    }
    set_ready(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    } catch {
      /* storage may be blocked */
    }
  }, [ids, ready]);

  useEffect(() => {
    if (!index) return;
    set_ids((current) => {
      const next = current.filter((id) => index.by_id.get(id)?.product);
      return next.length === current.length ? current : next;
    });
  }, [index]);

  const has = useCallback((id: number) => ids.includes(id), [ids]);
  const add = useCallback(
    (id: number) => {
      if (ids.includes(id)) return true;
      if (ids.length >= SELECTION_LIMIT) return false;
      set_ids([...ids, id]);
      return true;
    },
    [ids],
  );
  const remove = useCallback((id: number) => set_ids((current) => current.filter((item) => item !== id)), []);
  const toggle = useCallback(
    (id: number) => {
      if (ids.includes(id)) {
        set_ids(ids.filter((item) => item !== id));
        return true;
      }
      return add(id);
    },
    [ids, add],
  );
  const clear = useCallback(() => set_ids([]), []);
  const replace = useCallback((next: number[]) => set_ids([...new Set(next)].slice(0, SELECTION_LIMIT)), []);

  const value = useMemo(() => ({ ids, has, add, remove, toggle, clear, replace }), [ids, has, add, remove, toggle, clear, replace]);
  return <SelectionContext.Provider value={value}>{children}</SelectionContext.Provider>;
}

export function use_selection(): SelectionValue {
  const value = useContext(SelectionContext);
  if (!value) throw new Error("use_selection needs SelectionProvider");
  return value;
}
