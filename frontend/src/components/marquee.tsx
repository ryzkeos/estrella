import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

export function Marquee({ children }: { children: ReactNode }) {
  const box_ref = useRef<HTMLSpanElement>(null);
  const text_ref = useRef<HTMLSpanElement>(null);
  const [shift, set_shift] = useState(0);

  useEffect(() => {
    const box = box_ref.current;
    const text = text_ref.current;
    if (!box || !text) return;
    const measure = () => set_shift(Math.max(0, Math.ceil(text.scrollWidth - box.clientWidth)));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    observer.observe(text);
    return () => observer.disconnect();
  }, [children]);

  const style = shift > 0 ? ({ '--marquee_shift': `-${shift}px`, '--marquee_time': `${6 + shift / 25}s` } as CSSProperties) : undefined;

  return (
    <span ref={box_ref} className="marquee">
      <span ref={text_ref} className={shift > 0 ? 'marquee_text marquee_running' : 'marquee_text'} style={style}>
        {children}
      </span>
    </span>
  );
}
