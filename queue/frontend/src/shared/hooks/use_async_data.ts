import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/services/api_service";

export type AsyncStatus = "loading" | "error" | "success";

export interface AsyncState<T> {
  status: AsyncStatus;
  data: T | null;
  error: ApiError | null;
  reload: () => void;
}

export function use_async_data<T>(
  loader: (signal: AbortSignal) => Promise<T>,
  deps: unknown[],
  refresh_ms?: number,
): AsyncState<T> {
  const [status, set_status] = useState<AsyncStatus>("loading");
  const [data, set_data] = useState<T | null>(null);
  const [error, set_error] = useState<ApiError | null>(null);
  const [tick, set_tick] = useState(0);
  const loader_ref = useRef(loader);
  loader_ref.current = loader;
  const has_data = useRef(false);

  useEffect(() => {
    has_data.current = false;
    set_status("loading");
  }, deps);

  useEffect(() => {
    const controller = new AbortController();
    loader_ref
      .current(controller.signal)
      .then((result) => {
        has_data.current = true;
        set_data(result);
        set_error(null);
        set_status("success");
      })
      .catch((caught: unknown) => {
        if (caught instanceof DOMException && caught.name === "AbortError") return;
        if (has_data.current) return;
        set_error(caught instanceof ApiError ? caught : new ApiError(0, "unknown", "Something went wrong. Try again."));
        set_status("error");
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  useEffect(() => {
    if (!refresh_ms) return undefined;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") set_tick((value) => value + 1);
    }, refresh_ms);
    return () => window.clearInterval(timer);
  }, [refresh_ms]);

  const reload = useCallback(() => set_tick((value) => value + 1), []);
  return { status, data, error, reload };
}
