interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
}

interface Beam {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
}

interface Ring {
  x: number;
  y: number;
  life: number;
  max: number;
  color: string;
}

const BEAM_LIFE = 0.11;

/** Lasers, explosions, shockwaves, screen shake and screen flashes. */
export class Effects {
  private particles: Particle[] = [];
  private beams: Beam[] = [];
  private rings: Ring[] = [];
  private flash: { color: string; life: number; max: number } | null = null;
  shake = 0;
  readonly reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  clear(): void {
    this.particles = [];
    this.beams = [];
    this.rings = [];
    this.flash = null;
    this.shake = 0;
  }

  beam(x1: number, y1: number, x2: number, y2: number): void {
    this.beams.push({ x1, y1, x2, y2, life: BEAM_LIFE });
    this.burst(x2, y2, ['#ffffff', '#39ff88'], 5, 90, 0.25);
  }

  burst(x: number, y: number, colors: string[], count: number, speed: number, life = 0.8): void {
    const n = this.reduced ? Math.ceil(count / 3) : count;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random() * 0.9);
      const max = life * (0.6 + Math.random() * 0.6);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: max,
        max,
        size: 1.5 + Math.random() * 2.5,
        color: colors[i % colors.length],
      });
    }
  }

  ring(x: number, y: number, color: string): void {
    this.rings.push({ x, y, life: 0.5, max: 0.5, color });
  }

  shakeScreen(amount: number): void {
    if (!this.reduced) this.shake = Math.max(this.shake, amount);
  }

  flashScreen(color: string, duration: number): void {
    this.flash = { color, life: duration, max: duration };
  }

  update(dt: number): void {
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - 1.8 * dt;
      p.vy *= 1 - 1.8 * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const b of this.beams) b.life -= dt;
    this.beams = this.beams.filter((b) => b.life > 0);
    for (const r of this.rings) r.life -= dt;
    this.rings = this.rings.filter((r) => r.life > 0);
    if (this.flash) {
      this.flash.life -= dt;
      if (this.flash.life <= 0) this.flash = null;
    }
    this.shake = Math.max(0, this.shake - dt * 30);
  }

  draw(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const b of this.beams) {
      const a = b.life / BEAM_LIFE;
      ctx.strokeStyle = `rgba(57, 255, 136, ${0.35 * a})`;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(230, 255, 240, ${a})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    for (const r of this.rings) {
      const k = 1 - r.life / r.max;
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = 1 - k;
      ctx.lineWidth = 3 * (1 - k) + 0.5;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 8 + k * 70, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawFlash(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    if (!this.flash) return;
    ctx.globalAlpha = this.flash.life / this.flash.max;
    ctx.fillStyle = this.flash.color;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  }
}
