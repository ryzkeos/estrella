export interface RateLimiter {
  is_allowed: (key: string) => boolean;
  record: (key: string) => void;
  clear: (key: string) => void;
}

export function create_rate_limiter(max_attempts: number, window_ms: number): RateLimiter {
  const entries = new Map<string, { count: number; reset_at: number }>();

  const current = (key: string) => {
    const entry = entries.get(key);
    if (entry && entry.reset_at <= Date.now()) {
      entries.delete(key);
      return undefined;
    }
    return entry;
  };

  return {
    is_allowed: (key) => (current(key)?.count ?? 0) < max_attempts,
    record: (key) => {
      const entry = current(key);
      if (entry) entry.count += 1;
      else entries.set(key, { count: 1, reset_at: Date.now() + window_ms });
    },
    clear: (key) => {
      entries.delete(key);
    },
  };
}
