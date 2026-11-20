interface Star {
  x: number;
  y: number;
  /** depth 0..1, nearer stars are bigger, brighter and faster */
  z: number;
  phase: number;
}

/** Deep indigo space: a pre-rendered nebula plus three depths of drifting stars. */
export class Background {
  private stars: Star[] = [];
  private nebula: HTMLCanvasElement | null = null;
  private w = 0;
  private h = 0;

  resize(w: number, h: number): void {
    this.w = w;
    this.h = h;
    const count = Math.round((w * h) / 5200);
    this.stars = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      z: Math.random() ** 2,
      phase: Math.random() * Math.PI * 2,
    }));
    this.nebula = this.paintNebula(w, h);
  }

  private paintNebula(w: number, h: number): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w / 2));
    c.height = Math.max(1, Math.round(h / 2));
    const g = c.getContext('2d')!;
    g.scale(0.5, 0.5);
    const base = g.createLinearGradient(0, 0, 0, h);
    base.addColorStop(0, '#0b0618');
    base.addColorStop(0.6, '#120828');
    base.addColorStop(1, '#1a0b33');
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    const blobs: [number, number, number, string][] = [
      [0.18, 0.22, 0.55, 'rgba(120, 40, 200, 0.22)'],
      [0.72, 0.12, 0.45, 'rgba(255, 62, 165, 0.12)'],
      [0.45, 0.75, 0.6, 'rgba(70, 30, 160, 0.20)'],
      [0.9, 0.6, 0.35, 'rgba(57, 255, 136, 0.05)'],
    ];
    for (const [fx, fy, fr, color] of blobs) {
      const r = fr * Math.max(w, h);
      const grad = g.createRadialGradient(fx * w, fy * h, 0, fx * w, fy * h, r);
      grad.addColorStop(0, color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
    }
    return c;
  }

  update(dt: number, speed = 1): void {
    for (const s of this.stars) {
      s.y += (6 + s.z * 42) * dt * speed;
      if (s.y > this.h + 2) {
        s.y = -2;
        s.x = Math.random() * this.w;
      }
    }
  }

  draw(ctx: CanvasRenderingContext2D, time: number): void {
    if (this.nebula) ctx.drawImage(this.nebula, 0, 0, this.w, this.h);
    else {
      ctx.fillStyle = '#0b0618';
      ctx.fillRect(0, 0, this.w, this.h);
    }
    for (const s of this.stars) {
      const twinkle = 0.65 + 0.35 * Math.sin(time * (1 + s.z * 2) + s.phase);
      const size = 0.6 + s.z * 1.8;
      ctx.globalAlpha = (0.25 + s.z * 0.75) * twinkle;
      ctx.fillStyle = s.z > 0.85 ? '#ffe9a8' : '#e9e0ff';
      ctx.fillRect(s.x, s.y, size, size);
    }
    ctx.globalAlpha = 1;
  }
}
