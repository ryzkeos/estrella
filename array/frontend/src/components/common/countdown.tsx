"use client";
import { useEffect, useState } from "react";
import { Icon } from "./icon";

interface CountdownProps { until: string; onExpire: () => void }

export function Countdown({ until, onExpire }: CountdownProps) {
  const [left, set_left] = useState(() => Math.max(0, new Date(until).getTime() - Date.now()));
  useEffect(() => {
    const tick = () => {
      const remaining = Math.max(0, new Date(until).getTime() - Date.now());
      set_left(remaining);
      if (remaining === 0) onExpire();
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [until]);
  const minutes = Math.floor(left / 60000);
  const seconds = Math.floor((left % 60000) / 1000);
  return (
    <span className={`countdown ${left < 60000 ? "countdown_low" : ""}`} role="timer" aria-live="off">
      <Icon name="timer" size={18} />
      {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
    </span>
  );
}
