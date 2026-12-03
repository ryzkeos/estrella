"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cx } from "@/shared/utils/cx";
import styles from "./marquee.module.css";

export function Marquee({ text }: { text: string }) {
  const outer = useRef<HTMLSpanElement>(null);
  const inner = useRef<HTMLSpanElement>(null);
  const [distance, set_distance] = useState(0);

  useEffect(() => {
    const element = outer.current;
    const content = inner.current;
    if (!element || !content) return;
    const measure = () => {
      const overflow = content.scrollWidth - element.clientWidth;
      set_distance(overflow > 2 ? Math.ceil(overflow) : 0);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [text]);

  const style = distance
    ? ({ "--marquee_distance": `${distance}px`, "--marquee_time": `${Math.max(6, distance / 18 + 5)}s` } as CSSProperties)
    : undefined;

  return (
    <span ref={outer} className={cx(styles.marquee, distance > 0 && styles.sliding)} style={style} title={text}>
      <span ref={inner} className={styles.inner}>
        {text}
      </span>
    </span>
  );
}
