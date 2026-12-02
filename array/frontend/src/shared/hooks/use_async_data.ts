"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/services/api_service";

type Status = "loading" | "error" | "success";

export function use_async_data<T>(loader: (signal: AbortSignal) => Promise<T>, deps: unknown[]) {
  const [state, set_state] = useState<{ status: Status; data: T | null; error: string }>({ status: "loading", data: null, error: "" });
  const [tick, set_tick] = useState(0);
  const loader_ref = useRef(loader);
  loader_ref.current = loader;

  useEffect(() => {
    const controller = new AbortController();
    set_state((prev) => ({ ...prev, status: prev.data ? prev.status : "loading" }));
    loader_ref.current(controller.signal)
      .then((data) => set_state({ status: "success", data, error: "" }))
      .catch((error) => {
        if (controller.signal.aborted) return;
        set_state({ status: "error", data: null, error: error instanceof ApiError ? error.message : "Something Went Wrong. Try Again Later" });
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  const reload = useCallback(() => set_tick((value) => value + 1), []);
  return { ...state, reload };
}
