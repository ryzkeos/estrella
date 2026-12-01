import { useEffect, useRef } from 'react';
import { paint_wall } from '../lib/wall_texture';

export function CoverCanvas() {
  const canvas_ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvas_ref.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    const motion_query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const texture = document.createElement('canvas');
    let width = 0;
    let height = 0;
    let frame_id = 0;

    const flakes = Array.from({ length: 70 }, (_, index) => ({
      x: ((index * 137.5) % 100) / 100,
      speed: 0.00002 + ((index * 7) % 10) * 0.000006,
      size: 1 + ((index * 3) % 5) * 0.6,
      sway: 6 + ((index * 5) % 9),
      phase: index * 0.9,
    }));

    const draw = (time: number) => {
      context.clearRect(0, 0, width, height);
      context.drawImage(texture, 0, 0, width, height);
      context.fillStyle = '#d6f4ff';
      for (const flake of flakes) {
        const progress = (flake.phase / 10 + time * flake.speed) % 1;
        const x = width * flake.x + Math.sin(time * 0.001 + flake.phase) * flake.sway;
        const y = height * progress;
        context.globalAlpha = 0.25 + (flake.size / 4) * 0.5;
        context.beginPath();
        context.arc(x, y, flake.size, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;
    };

    const loop = (time: number) => {
      draw(time);
      frame_id = window.requestAnimationFrame(loop);
    };

    const start = () => {
      window.cancelAnimationFrame(frame_id);
      if (!motion_query.matches) frame_id = window.requestAnimationFrame(loop);
      else draw(0);
    };

    const resize = () => {
      const ratio = window.devicePixelRatio || 1;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      texture.width = Math.floor(width * ratio);
      texture.height = Math.floor(height * ratio);
      const texture_context = texture.getContext('2d');
      if (texture_context) {
        texture_context.setTransform(ratio, 0, 0, ratio, 0, 0);
        paint_wall(texture_context, width, height);
      }
      start();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    motion_query.addEventListener('change', start);
    return () => {
      window.cancelAnimationFrame(frame_id);
      observer.disconnect();
      motion_query.removeEventListener('change', start);
    };
  }, []);

  return <canvas ref={canvas_ref} className="cover_canvas" aria-hidden="true" />;
}
