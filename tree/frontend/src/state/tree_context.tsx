"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { ApiError } from "@/services/api_client";
import { tree_service } from "@/services/tree_service";
import { use_async_data, type AsyncStatus } from "@/shared/hooks/use_async_data";
import { build_index, type TreeIndex } from "@/shared/utils/tree_index";
import type { LevelInfo } from "@/types";

interface TreeValue {
  status: AsyncStatus;
  error: ApiError | null;
  index: TreeIndex | null;
  levels: LevelInfo[];
  reload: () => void;
}

const TreeContext = createContext<TreeValue | null>(null);

export function TreeProvider({ children }: { children: ReactNode }) {
  const state = use_async_data((signal) => tree_service.list(signal), []);
  const index = useMemo(() => (state.data ? build_index(state.data.nodes) : null), [state.data]);
  const value = useMemo(
    () => ({ status: state.status, error: state.error, index, levels: state.data?.levels ?? [], reload: state.reload }),
    [state.status, state.error, index, state.data, state.reload],
  );
  return <TreeContext.Provider value={value}>{children}</TreeContext.Provider>;
}

export function use_tree(): TreeValue {
  const value = useContext(TreeContext);
  if (!value) throw new Error("use_tree needs TreeProvider");
  return value;
}
