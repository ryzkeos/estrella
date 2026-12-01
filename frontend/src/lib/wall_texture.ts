export function paint_wall(context: CanvasRenderingContext2D, width: number, height: number): void {
  const size = Math.max(width, height);

  context.fillStyle = '#050d18';
  context.fillRect(0, 0, width, height);

  const stripe = Math.max(48, width / 14);
  for (let x = 0, index = 0; x < width; x += stripe, index += 1) {
    context.fillStyle = index % 2 === 0 ? 'rgba(92, 225, 255, 0.025)' : 'rgba(0, 0, 0, 0.1)';
    context.fillRect(x, 0, stripe, height);
  }

  context.save();
  context.strokeStyle = 'rgba(214, 236, 255, 0.05)';
  context.lineWidth = 1;
  const cell = Math.max(56, Math.min(width, height) / 9);
  for (let x = 0; x <= width + cell; x += cell) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x - height * 0.35, height);
    context.stroke();
  }
  for (let y = 0; y <= height; y += cell) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(width, y);
    context.stroke();
  }
  context.restore();

  for (const corner of [0.12, 0.88]) {
    const glow = context.createRadialGradient(width * corner, 0, 0, width * corner, 0, size * 0.65);
    glow.addColorStop(0, 'rgba(92, 225, 255, 0.16)');
    glow.addColorStop(0.4, 'rgba(92, 225, 255, 0.04)');
    glow.addColorStop(1, 'rgba(92, 225, 255, 0)');
    context.fillStyle = glow;
    context.fillRect(0, 0, width, height);
  }

  const vignette = context.createRadialGradient(width / 2, height / 2, size * 0.15, width / 2, height / 2, size * 0.8);
  vignette.addColorStop(0, 'rgba(0, 6, 14, 0)');
  vignette.addColorStop(1, 'rgba(0, 6, 14, 0.78)');
  context.fillStyle = vignette;
  context.fillRect(0, 0, width, height);
}
