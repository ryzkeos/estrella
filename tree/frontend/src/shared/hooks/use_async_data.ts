"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { to_api_error, type ApiError } from "@/services/api_client";

export type AsyncStatus = "loading" | "error" | "success";

export function use_async_data<T>(fetcher: (signal: AbortSignal) => Promise<T>, deps: unknown[]) {
  const [status, set_status] = useState<AsyncStatus>("loading");
  const [data, set_data] = useState<T | null>(null);
  const [error, set_error] = useState<ApiError | null>(null);
  const [tick, set_tick] = useState(0);
  const fetcher_ref = useRef(fetcher);
  fetcher_ref.current = fetcher;

  useEffect(() => {
    const controller = new AbortController();
    set_status("loading");
    set_error(null);
    fetcher_ref.current(controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        set_data(result);
        set_status("success");
      })
      .catch((caught) => {
        if (controller.signal.aborted) return;
        set_error(to_api_error(caught));
        set_status("error");
      });
    return () => controller.abort();
  }, [...deps, tick]);

  const reload = useCallback(() => set_tick((value) => value + 1), []);
  return { status, data, error, reload, set_data };
}
