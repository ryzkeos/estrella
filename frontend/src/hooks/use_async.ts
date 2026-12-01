import { useCallback, useEffect, useRef, useState } from 'react';
import { error_message } from '../lib/api';

export interface AsyncState<T> {
  data: T | null;
  error: string | null;
  is_loading: boolean;
  reload: () => void;
}

interface InternalState<T> {
  data: T | null;
  error: string | null;
  is_loading: boolean;
}

export function use_async<T>(loader: () => Promise<T>, deps: readonly unknown[]): AsyncState<T> {
  const [state, set_state] = useState<InternalState<T>>({ data: null, error: null, is_loading: true });
  const [reload_count, set_reload_count] = useState(0);
  const key = JSON.stringify(deps);
  const previous_key = useRef(key);

  useEffect(() => {
    let is_current = true;
    const key_changed = previous_key.current !== key;
    previous_key.current = key;
    set_state((previous) => ({ data: key_changed ? null : previous.data, error: null, is_loading: true }));
    loader()
      .then((data) => {
        if (is_current) set_state({ data, error: null, is_loading: false });
      })
      .catch((error: unknown) => {
        if (is_current) set_state((previous) => ({ data: previous.data, error: error_message(error), is_loading: false }));
      });
    return () => {
      is_current = false;
    };
  }, [key, reload_count]);

  const reload = useCallback(() => set_reload_count((count) => count + 1), []);

  return { ...state, reload };
}
