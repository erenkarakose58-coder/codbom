import type { Level } from '../content/types';
import type { Sfx } from './audio';
import type { Effects } from './effects';
import { fallSeconds, MAX_ON_SCREEN, spawnGapSeconds, type Tempo } from './pace';
import { accuracy, POINTS_PER_CHAR, POINTS_PER_LINE, stars, wpm } from './scoring';
import { drawShip, shipNose } from './ship';
import { CODE_FONT, drawTarget, PLATE_H, PLATE_PAD, type Target, type TargetMode } from './targets';
import { backspace, candidates, createTyping, press, prune } from './typing';

export const MAX_HULL = 5;
const RESPAWN_DELAY = 1.5;
const EMPTY_SPAWN_DELAY = 0.6;
/** Plate centre where targets appear: just below the top HUD bar. */
const START_Y = 96;
const FADE_IN = 0.45;
const WIN_DELAY = 1.5;
const LOSE_DELAY = 1.4;

/** The open sky the targets fall through, in CSS pixels. */
export interface PlayField {
  left: number;
  right: number;
  ground: number;
  /** The editor panel when it sits beside the sky; targets above it land on its top edge. */
  panel: { left: number; top: number } | null;
}

/** Where a target centred at x with this plate width hits: the ground, or the top of the editor. */
export function groundAt(field: PlayField, x: number, width: number): number {
  if (field.panel && x + width / 2 > field.panel.left - 6) return field.panel.top - 8;
  return field.ground;
}

export interface GameStats {
  score: number;
  wpm: number;
  accuracy: number;
  hull: number;
  filled: number;
  total: number;
}

export interface GameEnd {
  finished: boolean;
  correct: number;
  wrong: number;
  damage: number;
  seconds: number;
  score: number;
  wpm: number;
  accuracy: number;
  stars: number;
}

export interface GameHooks {
  /** A line was shot down; (x, y) is where its text started on screen. */
  onFill(lineIndex: number, x: number, y: number): void;
  onStats(stats: GameStats): void;
  onEnd(result: GameEnd): void;
}

function shuffle<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

export function shipPosition(field: PlayField): { x: number; y: number } {
  const right = field.panel ? field.panel.left : field.right;
  return { x: (field.left + right) / 2, y: field.ground - 34 };
}

export class Game {
  paused = false;
  readonly total: number;
  private targets: Target[] = [];
  private queue: { line: number; readyAt: number }[];
  private filled = new Set<number>();
  private typing = createTyping();
  private nextId = 1;
  private clock = 0;
  private spawnTimer = 0;
  private emptyFor = EMPTY_SPAWN_DELAY;
  private correct = 0;
  private wrong = 0;
  private damage = 0;
  private hull = MAX_HULL;
  private score = 0;
  private typingStart: number | null = null;
  private ending: { at: number; stoppedAt: number; finished: boolean; fired: boolean } | null = null;
  private shipAngle = 0;
  private shipFlash = 0;
  private recoil = 0;
  private shipAlive = true;
  private statsTimer = 0;
  private field: PlayField | null = null;

  constructor(
    private readonly level: Level,
    private readonly levelIndex: number,
    private readonly tempo: Tempo,
    private readonly hooks: GameHooks,
    private readonly fx: Effects,
    private readonly sfx: Sfx,
    private readonly ctx: CanvasRenderingContext2D,
  ) {
    const falling = level.lines.flatMap((line, i) => (line.falls ? [i] : []));
    this.queue = shuffle(falling).map((line) => ({ line, readyAt: 0 }));
    this.total = falling.length;
  }

  get filledLines(): ReadonlySet<number> {
    return this.filled;
  }

  get over(): boolean {
    return this.ending !== null;
  }

  // ---------- input ----------

  /** Returns true when the key was used by the game. */
  handleKey(e: KeyboardEvent): boolean {
    if (this.paused || this.ending) return false;
    if (e.key === 'Backspace') {
      e.preventDefault();
      this.typing = backspace(this.typing);
      return true;
    }
    if (e.key.length !== 1 || e.metaKey || (e.ctrlKey && !e.altKey) || e.isComposing) return false;
    e.preventDefault();

    if (this.typingStart === null) this.typingStart = this.clock;
    const { state, outcome } = press(this.typing, e.key, this.targets);
    if (outcome.kind === 'miss') {
      this.wrong++;
      this.shipFlash = 1;
      this.sfx.miss();
      return true;
    }

    this.typing = state;
    this.correct++;
    this.score += POINTS_PER_CHAR;
    const aim = this.targets.find((t) => t.id === outcome.aimId);
    if (aim && this.field) {
      const ship = shipPosition(this.field);
      this.shipAngle = Math.atan2(aim.x - ship.x, ship.y - aim.y);
      const nose = shipNose(ship.x, ship.y, this.shipAngle);
      this.fx.beam(nose.x, nose.y, aim.x, aim.y);
      aim.hitFlash = 1;
      this.recoil = 1;
      this.sfx.laser();
      if (outcome.completedId !== null) this.destroy(aim);
    }
    return true;
  }

  // ---------- simulation ----------

  update(dt: number, field: PlayField): void {
    this.field = field;
    if (this.paused) return;
    this.clock += dt;
    this.shipFlash = Math.max(0, this.shipFlash - dt * 4);
    this.recoil = Math.max(0, this.recoil - dt * 10);
    for (const t of this.targets) t.hitFlash = Math.max(0, t.hitFlash - dt * 5);

    if (this.ending) {
      if (!this.ending.fired && this.clock >= this.ending.at) {
        this.ending.fired = true;
        if (this.ending.finished) this.sfx.win();
        this.hooks.onEnd(this.result());
      }
      if (!this.ending.finished) return; // the sky freezes when the ship is lost
    }

    for (const t of this.targets) {
      t.t += dt / t.fall;
      t.age += dt;
      const half = t.width / 2 + 8;
      const minX = field.left + half;
      const maxX = field.right - half;
      t.x = maxX > minX ? Math.min(maxX, Math.max(minX, t.x)) : (field.left + field.right) / 2;
      const groundY = groundAt(field, t.x, t.width) - PLATE_H / 2 - 2;
      t.y = START_Y + (groundY - START_Y) * Math.min(1, t.t);
    }
    for (const t of this.targets.filter((t) => t.t >= 1)) this.land(t, field);
    this.typing = prune(this.typing, this.targets);

    if (!this.ending) this.spawnIfDue(dt, field);
    this.aimShip(dt, field);

    this.statsTimer -= dt;
    if (this.statsTimer <= 0) {
      this.statsTimer = 0.1;
      this.hooks.onStats(this.stats());
    }
  }

  private spawnIfDue(dt: number, field: PlayField): void {
    this.emptyFor = this.targets.length === 0 ? this.emptyFor + dt : 0;
    this.spawnTimer -= dt;
    const ready = this.queue.findIndex((q) => q.readyAt <= this.clock);
    if (ready < 0 || this.targets.length >= MAX_ON_SCREEN) return;
    if (this.spawnTimer > 0 && this.emptyFor < EMPTY_SPAWN_DELAY) return;
    const [{ line }] = this.queue.splice(ready, 1);
    this.spawn(line, field);
  }

  private spawn(lineIndex: number, field: PlayField): void {
    const text = this.level.lines[lineIndex].code;
    this.ctx.font = CODE_FONT;
    const width = this.ctx.measureText(text).width + PLATE_PAD * 2;
    const half = width / 2 + 8;
    const minX = field.left + half;
    const maxX = field.right - half;

    let x = (field.left + field.right) / 2;
    if (maxX > minX) {
      // keep new targets away from the ones still near the top
      const near = this.targets.filter((t) => t.t < 0.4);
      let best = -Infinity;
      for (let i = 0; i < 12; i++) {
        const candidate = minX + Math.random() * (maxX - minX);
        const room = near.length === 0 ? 0 : Math.min(...near.map((t) => Math.abs(t.x - candidate)));
        if (room > best) {
          best = room;
          x = candidate;
        }
      }
    }

    this.targets.push({
      id: this.nextId++,
      lineIndex,
      text,
      x,
      y: START_Y,
      t: 0,
      fall: fallSeconds(text.length, this.tempo, this.levelIndex),
      width,
      phase: Math.random() * Math.PI * 2,
      hitFlash: 0,
      age: 0,
    });
    this.spawnTimer = spawnGapSeconds(text.length, this.tempo, this.levelIndex);
  }

  private destroy(target: Target): void {
    this.targets = this.targets.filter((t) => t !== target);
    this.filled.add(target.lineIndex);
    this.score += POINTS_PER_LINE;
    this.fx.burst(target.x, target.y - 20, ['#39ff88', '#ff3ea5', '#ffd23f', '#ffffff'], 42, 280);
    this.fx.ring(target.x, target.y - 10, 'rgba(57, 255, 136, 0.9)');
    this.fx.shakeScreen(4);
    this.sfx.boom();
    this.hooks.onFill(target.lineIndex, target.x - target.width / 2 + PLATE_PAD, target.y);
    this.typing = prune(this.typing, this.targets);
    if (this.filled.size === this.total) {
      this.ending = { at: this.clock + WIN_DELAY, stoppedAt: this.clock, finished: true, fired: false };
      this.hooks.onStats(this.stats());
    }
  }

  private land(target: Target, field: PlayField): void {
    this.targets = this.targets.filter((t) => t !== target);
    this.damage++;
    this.hull--;
    this.queue.push({ line: target.lineIndex, readyAt: this.clock + RESPAWN_DELAY });
    this.fx.burst(target.x, groundAt(field, target.x, target.width), ['#ff5c6c', '#ff9f5a', '#ffd23f'], 30, 220);
    this.fx.shakeScreen(12);
    this.fx.flashScreen('rgba(255, 60, 90, 0.22)', 0.35);
    this.sfx.damage();
    this.shipFlash = 1;
    if (this.hull <= 0 && !this.ending) {
      this.shipAlive = false;
      const ship = shipPosition(field);
      this.fx.burst(ship.x, ship.y, ['#ff3ea5', '#ffd23f', '#ffffff', '#ff5c6c'], 70, 340, 1.2);
      this.fx.ring(ship.x, ship.y, 'rgba(255, 62, 165, 0.9)');
      this.sfx.lose();
      this.ending = { at: this.clock + LOSE_DELAY, stoppedAt: this.clock, finished: false, fired: false };
    }
    this.hooks.onStats(this.stats());
  }

  private aimShip(dt: number, field: PlayField): void {
    const ship = shipPosition(field);
    const cands = candidates(this.typing, this.targets);
    let goal = 0;
    if (cands.length > 0) {
      const aim = cands.reduce((a, b) => (b.y > a.y ? b : a));
      goal = Math.atan2(aim.x - ship.x, ship.y - aim.y);
    }
    this.shipAngle += (goal - this.shipAngle) * Math.min(1, dt * 10);
  }

  private seconds(): number {
    const end = this.ending ? this.ending.stoppedAt : this.clock;
    return this.typingStart === null ? 0 : end - this.typingStart;
  }

  private stats(): GameStats {
    return {
      score: this.score,
      wpm: wpm(this.correct, this.seconds()),
      accuracy: accuracy(this.correct, this.wrong),
      hull: this.hull,
      filled: this.filled.size,
      total: this.total,
    };
  }

  private result(): GameEnd {
    const finished = this.ending?.finished ?? false;
    return {
      finished,
      correct: this.correct,
      wrong: this.wrong,
      damage: this.damage,
      seconds: this.seconds(),
      score: this.score,
      wpm: wpm(this.correct, this.seconds()),
      accuracy: accuracy(this.correct, this.wrong),
      stars: stars({ finished, correct: this.correct, wrong: this.wrong, damage: this.damage }),
    };
  }

  // ---------- drawing ----------

  draw(ctx: CanvasRenderingContext2D, field: PlayField, time: number): void {
    // ground line, up to the editor panel
    const groundRight = field.panel ? field.panel.left - 12 : field.right;
    const ground = ctx.createLinearGradient(field.left, 0, groundRight, 0);
    ground.addColorStop(0, 'rgba(57, 255, 136, 0)');
    ground.addColorStop(0.5, 'rgba(57, 255, 136, 0.45)');
    ground.addColorStop(1, 'rgba(57, 255, 136, 0)');
    ctx.fillStyle = ground;
    ctx.fillRect(field.left, field.ground, groundRight - field.left, 1.5);

    const cands = candidates(this.typing, this.targets);
    const ids = new Set(cands.map((t) => t.id));
    const aimId = cands.length > 0 ? cands.reduce((a, b) => (b.y > a.y ? b : a)).id : null;
    for (const t of this.targets) {
      const mode: TargetMode = t.id === aimId ? 'aim' : ids.has(t.id) ? 'candidate' : 'idle';
      ctx.globalAlpha = Math.min(1, t.age / FADE_IN);
      drawTarget(ctx, t, ids.has(t.id) ? this.typing.buffer.length : 0, mode, time);
      ctx.globalAlpha = 1;
    }

    const ship = shipPosition(field);
    if (this.shipAlive) drawShip(ctx, ship.x, ship.y + this.recoil * 3, this.shipAngle, time, this.shipFlash);

    // what the player has typed so far, under the ship
    if (this.typing.buffer) {
      ctx.font = "13px 'JetBrains Mono Variable', ui-monospace, monospace";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#39ff88';
      ctx.fillText(`› ${this.typing.buffer}`, ship.x, field.ground + 20);
      ctx.textAlign = 'left';
    }
  }
}
