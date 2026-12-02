"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/common/button";
import { IconButton } from "@/components/common/icon_button";
import { Modal } from "@/components/common/modal";
import { Row } from "@/components/common/row";

const VIEW_PX = 288;
const OUTPUT_PX = 256;
const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const KEY_STEP_PX = 12;

interface AvatarCropperProps { file: File; saving: boolean; onCancel: () => void; onSave: (data_url: string) => void }

interface Point { x: number; y: number }

export function AvatarCropper({ file, saving, onCancel, onSave }: AvatarCropperProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const image = useRef<HTMLImageElement | null>(null);
  const drag = useRef<{ start: Point; origin: Point } | null>(null);
  const [ready, set_ready] = useState(false);
  const [zoom, set_zoom] = useState(MIN_ZOOM);
  const [offset, set_offset] = useState<Point>({ x: 0, y: 0 });

  const limit = useCallback((point: Point, current_zoom: number): Point => {
    const img = image.current;
    if (!img) return point;
    const scale = (VIEW_PX / Math.min(img.naturalWidth, img.naturalHeight)) * current_zoom;
    const max_x = Math.max(0, (img.naturalWidth * scale - VIEW_PX) / 2);
    const max_y = Math.max(0, (img.naturalHeight * scale - VIEW_PX) / 2);
    return { x: Math.min(max_x, Math.max(-max_x, point.x)), y: Math.min(max_y, Math.max(-max_y, point.y)) };
  }, []);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { image.current = img; set_ready(true); };
    img.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const paint = useCallback((target: HTMLCanvasElement, size: number, ratio: number) => {
    const img = image.current;
    const ctx = target.getContext("2d");
    if (!img || !ctx) return;
    const scale = (size / Math.min(img.naturalWidth, img.naturalHeight)) * zoom;
    const width = img.naturalWidth * scale;
    const height = img.naturalHeight * scale;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(img, size / 2 - width / 2 + offset.x * ratio, size / 2 - height / 2 + offset.y * ratio, width, height);
  }, [zoom, offset]);

  useEffect(() => {
    const target = canvas.current;
    if (!ready || !target) return;
    const dpr = window.devicePixelRatio || 1;
    target.width = VIEW_PX * dpr;
    target.height = VIEW_PX * dpr;
    const ctx = target.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint(target, VIEW_PX, 1);
    const style = getComputedStyle(target);
    ctx.fillStyle = style.getPropertyValue("--overlay") || "rgba(0,0,0,0.5)";
    ctx.beginPath();
    ctx.rect(0, 0, VIEW_PX, VIEW_PX);
    ctx.arc(VIEW_PX / 2, VIEW_PX / 2, VIEW_PX / 2 - 2, 0, Math.PI * 2, true);
    ctx.fill("evenodd");
  }, [ready, paint]);

  const change_zoom = (value: number) => {
    const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));
    set_zoom(next);
    set_offset((current) => limit(current, next));
  };

  const on_down = (event: React.PointerEvent<HTMLCanvasElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { start: { x: event.clientX, y: event.clientY }, origin: offset };
  };
  const on_move = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const state = drag.current;
    if (!state) return;
    const box = event.currentTarget.getBoundingClientRect();
    const factor = VIEW_PX / box.width;
    set_offset(limit({ x: state.origin.x + (event.clientX - state.start.x) * factor, y: state.origin.y + (event.clientY - state.start.y) * factor }, zoom));
  };
  const on_key = (event: React.KeyboardEvent) => {
    const moves: Record<string, Point> = { ArrowLeft: { x: -KEY_STEP_PX, y: 0 }, ArrowRight: { x: KEY_STEP_PX, y: 0 }, ArrowUp: { x: 0, y: -KEY_STEP_PX }, ArrowDown: { x: 0, y: KEY_STEP_PX } };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    set_offset((current) => limit({ x: current.x + move.x, y: current.y + move.y }, zoom));
  };

  const save = () => {
    const output = document.createElement("canvas");
    output.width = OUTPUT_PX;
    output.height = OUTPUT_PX;
    paint(output, OUTPUT_PX, OUTPUT_PX / VIEW_PX);
    onSave(output.toDataURL("image/jpeg", 0.88));
  };

  return (
    <Modal open title="Adjust Photo" onClose={onCancel} footer={<><Button onClick={onCancel}>Cancel</Button><Button variant="primary" icon="check" loading={saving} disabled={!ready} onClick={save}>Save Photo</Button></>}>
      <div className="cropper">
        <canvas ref={canvas} className="cropper_canvas" tabIndex={0} role="img" aria-label="Photo crop area. Drag or use the arrow keys to move the photo." onPointerDown={on_down} onPointerMove={on_move} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onKeyDown={on_key} />
        <Row justify="between" className="cropper_zoom">
          <IconButton icon="zoom_out" label="Zoom Out" onClick={() => change_zoom(zoom - 0.2)} disabled={zoom <= MIN_ZOOM} />
          <input type="range" aria-label="Zoom" min={MIN_ZOOM} max={MAX_ZOOM} step={0.01} value={zoom} onChange={(event) => change_zoom(Number(event.target.value))} />
          <IconButton icon="zoom_in" label="Zoom In" onClick={() => change_zoom(zoom + 0.2)} disabled={zoom >= MAX_ZOOM} />
        </Row>
        <p className="muted">Drag the photo to move it. Use the slider to zoom.</p>
      </div>
    </Modal>
  );
}
