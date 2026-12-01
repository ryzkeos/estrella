import { useCallback, useEffect, useRef, useState } from 'react';
import { error_message } from '../../lib/api';

export function use_load<T>(loader: (signal: AbortSignal) => Promise<T>, deps: unknown[]) {
  const [data, set_data] = useState<T | null>(null);
  const [loading, set_loading] = useState(true);
  const [error, set_error] = useState<string | null>(null);
  const [tick, set_tick] = useState(0);
  const loader_ref = useRef(loader);
  loader_ref.current = loader;

  useEffect(() => {
    const controller = new AbortController();
    set_loading(true);
    set_error(null);
    loader_ref.current(controller.signal)
      .then(result => {
        if (controller.signal.aborted) return;
        set_data(result);
        set_loading(false);
      })
      .catch(err => {
        if (controller.signal.aborted || (err as Error).name === 'AbortError') return;
        set_error(error_message(err));
        set_loading(false);
      });
    return () => controller.abort();
  }, [...deps, tick]);

  const reload = useCallback(() => set_tick(value => value + 1), []);
  return { data, loading, error, reload, set_data };
}
