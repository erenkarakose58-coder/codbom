import type { TypingTarget } from './typing';

export const CODE_FONT = "15px 'JetBrains Mono Variable', ui-monospace, Consolas, monospace";
export const PLATE_H = 30;
export const PLATE_PAD = 13;

/** A bug drone carrying one line of code. (x, y) is the centre of the code plate. */
export interface Target extends TypingTarget {
  lineIndex: number;
  x: number;
  /** fall progress 0..1 */
  t: number;
  /** seconds from top to ground */
  fall: number;
  width: number;
  phase: number;
  hitFlash: number;
  /** seconds since spawn, for the fade-in */
  age: number;
}

export type TargetMode = 'idle' | 'candidate' | 'aim';

function drawBug(ctx: CanvasRenderingContext2D, x: number, y: number, time: number, mode: TargetMode, phase: number): void {
  const accent = mode === 'idle' ? '#ff6bd6' : '#39ff88';
  const step = Math.sin(time * 9 + phase);

  ctx.strokeStyle = 'rgba(255, 107, 214, 0.75)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  for (let i = -1; i <= 1; i++) {
    const swing = step * (i === 0 ? -3 : 3);
    ctx.beginPath();
    ctx.moveTo(x - 9, y + i * 4);
    ctx.lineTo(x - 18, y + i * 6 - 3 + swing);
    ctx.lineTo(x - 21, y + i * 8 + swing);
    ctx.moveTo(x + 9, y + i * 4);
    ctx.lineTo(x + 18, y + i * 6 - 3 - swing);
    ctx.lineTo(x + 21, y + i * 8 - swing);
    ctx.stroke();
  }

  // antennae
  ctx.beginPath();
  ctx.moveTo(x - 4, y - 8);
  ctx.quadraticCurveTo(x - 8, y - 17, x - 13, y - 18 + step);
  ctx.moveTo(x + 4, y - 8);
  ctx.quadraticCurveTo(x + 8, y - 17, x + 13, y - 18 - step);
  ctx.stroke();

  // body
  const body = ctx.createRadialGradient(x - 3, y - 4, 1, x, y, 15);
  body.addColorStop(0, '#5b2a7e');
  body.addColorStop(1, '#22092f');
  ctx.fillStyle = body;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(x, y, 12, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // shell split
  ctx.beginPath();
  ctx.moveTo(x, y - 10);
  ctx.lineTo(x, y + 10);
  ctx.strokeStyle = 'rgba(255, 107, 214, 0.45)';
  ctx.stroke();

  // eyes
  ctx.shadowColor = mode === 'idle' ? 'rgba(255, 210, 63, 0.9)' : 'rgba(57, 255, 136, 0.9)';
  ctx.shadowBlur = 8;
  ctx.fillStyle = mode === 'idle' ? '#ffd23f' : '#39ff88';
  ctx.beginPath();
  ctx.arc(x - 4, y + 5, 2.2, 0, Math.PI * 2);
  ctx.arc(x + 4, y + 5, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
}

export function drawTarget(
  ctx: CanvasRenderingContext2D,
  target: Target,
  typed: number,
  mode: TargetMode,
  time: number,
): void {
  const wobble = Math.sin(time * 1.4 + target.phase) * 3;
  const jitter = target.hitFlash > 0 ? (Math.random() - 0.5) * 3 * target.hitFlash : 0;
  const x = target.x + wobble + jitter;
  const y = target.y;
  const w = target.width;
  const left = x - w / 2;
  const top = y - PLATE_H / 2;

  // tethers from the bug to the plate
  ctx.strokeStyle = 'rgba(186, 156, 255, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - 8, y - 30);
  ctx.lineTo(left + 10, top);
  ctx.moveTo(x + 8, y - 30);
  ctx.lineTo(left + w - 10, top);
  ctx.stroke();

  drawBug(ctx, x, y - 34, time, mode, target.phase);

  // plate
  const danger = target.t > 0.72;
  const pulse = danger ? 0.5 + 0.5 * Math.sin(time * 10) : 0;
  ctx.fillStyle = 'rgba(14, 7, 30, 0.92)';
  ctx.beginPath();
  ctx.roundRect(left, top, w, PLATE_H, 8);
  ctx.fill();
  if (target.hitFlash > 0) {
    ctx.fillStyle = `rgba(57, 255, 136, ${0.22 * target.hitFlash})`;
    ctx.fill();
  }
  if (mode === 'aim') {
    ctx.shadowColor = 'rgba(57, 255, 136, 0.8)';
    ctx.shadowBlur = 14;
  }
  ctx.strokeStyle =
    mode === 'aim'
      ? '#39ff88'
      : mode === 'candidate'
        ? 'rgba(57, 255, 136, 0.55)'
        : danger
          ? `rgba(255, 92, 108, ${0.45 + 0.5 * pulse})`
          : 'rgba(186, 156, 255, 0.35)';
  ctx.lineWidth = mode === 'aim' ? 2 : 1.3;
  ctx.stroke();
  ctx.shadowBlur = 0;

  // code text: typed part green, the rest white
  ctx.font = CODE_FONT;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const done = target.text.slice(0, typed);
  const rest = target.text.slice(typed);
  const tx = left + PLATE_PAD;
  ctx.fillStyle = '#39ff88';
  ctx.fillText(done, tx, y + 1);
  const doneWidth = ctx.measureText(done).width;
  ctx.fillStyle = typed > 0 ? '#ffffff' : '#efe6ff';
  ctx.fillText(rest, tx + doneWidth, y + 1);

  // the next character to type gets an underline
  if (typed > 0 && rest.length > 0) {
    const nextWidth = ctx.measureText(rest[0]).width;
    ctx.fillStyle = '#39ff88';
    ctx.fillRect(tx + doneWidth, y + 10, Math.max(nextWidth, 6), 2);
  }
}
