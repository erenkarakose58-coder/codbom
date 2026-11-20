/**
 * The codbom ship seen from above: a slim hull with chevron wings on each side,
 * so the silhouette reads like "<|>". Nose points up (negative y) before rotation.
 */
export function drawShip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  time: number,
  flash = 0,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // engine flames
  const flicker = 0.75 + 0.25 * Math.sin(time * 38) + 0.1 * Math.sin(time * 61);
  for (const ex of [-5, 5]) {
    const len = 16 * flicker;
    const grad = ctx.createLinearGradient(0, 24, 0, 24 + len);
    grad.addColorStop(0, 'rgba(255, 240, 200, 0.95)');
    grad.addColorStop(0.35, 'rgba(255, 62, 165, 0.85)');
    grad.addColorStop(1, 'rgba(255, 62, 165, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(ex - 3.2, 24);
    ctx.lineTo(ex + 3.2, 24);
    ctx.lineTo(ex, 24 + len);
    ctx.closePath();
    ctx.fill();
  }

  // chevron wings: "<" on the left, ">" on the right
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(255, 62, 165, 0.8)';
  ctx.shadowBlur = 12;
  ctx.strokeStyle = flash > 0 ? `rgb(255, ${Math.round(62 + 120 * (1 - flash))}, 120)` : '#ff3ea5';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-11, -4);
  ctx.lineTo(-29, 11);
  ctx.lineTo(-11, 24);
  ctx.moveTo(11, -4);
  ctx.lineTo(29, 11);
  ctx.lineTo(11, 24);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // hull
  const hull = ctx.createLinearGradient(-10, 0, 10, 0);
  hull.addColorStop(0, '#2a1752');
  hull.addColorStop(0.5, '#4a2c8a');
  hull.addColorStop(1, '#1d0f3d');
  ctx.fillStyle = hull;
  ctx.strokeStyle = '#c9b2ff';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, -32);
  ctx.bezierCurveTo(7, -22, 10, -10, 10, 4);
  ctx.lineTo(9, 22);
  ctx.quadraticCurveTo(8, 27, 3, 27);
  ctx.lineTo(-3, 27);
  ctx.quadraticCurveTo(-8, 27, -9, 22);
  ctx.lineTo(-10, 4);
  ctx.bezierCurveTo(-10, -10, -7, -22, 0, -32);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // cockpit
  ctx.shadowColor = 'rgba(57, 255, 136, 0.9)';
  ctx.shadowBlur = 10;
  const glass = ctx.createLinearGradient(0, -20, 0, 2);
  glass.addColorStop(0, '#c9ffe0');
  glass.addColorStop(1, '#39ff88');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.ellipse(0, -9, 4.2, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // hull stripe
  ctx.fillStyle = 'rgba(255, 210, 63, 0.9)';
  ctx.fillRect(-1.2, 6, 2.4, 14);

  ctx.restore();
}

/** Where shots leave the ship, given its centre and angle. */
export function shipNose(x: number, y: number, angle: number): { x: number; y: number } {
  return { x: x + Math.sin(angle) * 32, y: y - Math.cos(angle) * 32 };
}
