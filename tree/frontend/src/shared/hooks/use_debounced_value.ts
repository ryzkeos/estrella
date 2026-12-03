"use client";

import { useEffect, useState } from "react";

export function use_debounced_value<T>(value: T, delay = 300): T {
  const [debounced, set_debounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => set_debounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
