import { useCallback, useRef, useState } from 'react';

export function use_busy() {
  const [is_busy, set_is_busy] = useState(false);
  const busy_ref = useRef(false);

  const run = useCallback(async (task: () => Promise<void>) => {
    if (busy_ref.current) return;
    busy_ref.current = true;
    set_is_busy(true);
    try {
      await task();
    } finally {
      busy_ref.current = false;
      set_is_busy(false);
    }
  }, []);

  return { run, is_busy };
}
