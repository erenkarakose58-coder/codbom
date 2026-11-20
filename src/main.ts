import '@fontsource-variable/jetbrains-mono';
import '@fontsource-variable/space-grotesk';
import './styles.css';
import { SECTIONS } from './content';
import { Editor } from './editor/editor';
import { Output } from './editor/runner';
import { Sfx } from './game/audio';
import { Background } from './game/background';
import { Effects } from './game/effects';
import { Game, MAX_HULL, shipPosition, type GameEnd, type PlayField } from './game/game';
import { drawShip } from './game/ship';
import { isLevelUnlocked, isSectionUnlocked, recordStars, sectionStars } from './progress';
import { loadSave, writeSave } from './storage';
import { Hud } from './ui/hud';
import {
  renderIntro,
  renderLevels,
  renderMenu,
  renderPause,
  renderResult,
  renderSections,
  renderSettings,
  type ScreenKeys,
} from './ui/screens';

type Mode = 'menu' | 'intro' | 'play' | 'pause' | 'result';

const el = (id: string) => document.getElementById(id)!;
const HUD_RAIL_WIDTH = 132;
const FLY_MS = 520;

class App {
  private canvas = el('game') as HTMLCanvasElement;
  private ctx = this.canvas.getContext('2d')!;
  private screen = el('screen');
  private panel = el('panel');
  private hud = new Hud();
  private editor = new Editor(el('editor-tabs'), el('code'), el('hint'));
  private output = new Output(el('output'));
  private bg = new Background();
  private fx = new Effects();
  private sfx = new Sfx();
  private save = loadSave();
  private unlockAll = new URLSearchParams(location.search).get('unlock') === 'all';
  private game: Game | null = null;
  private current = { s: 0, l: 0 };
  private mode: Mode = 'menu';
  private keys: ScreenKeys = {};
  private field: PlayField = { left: 0, right: 0, ground: 0, panel: null };
  private w = 0;
  private h = 0;
  private last = 0;
  private time = 0;
  /** Shortcuts are ignored until this time (ms), so late keystrokes don't press them. */
  private keysLockedUntil = 0;

  boot(): void {
    this.setSound(this.save.settings.sound, false);
    this.hud.soundButton.addEventListener('click', () => this.setSound(!this.save.settings.sound));
    this.hud.pauseButton.addEventListener('click', () => this.pause());
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('keydown', (e) => this.onKey(e));
    window.addEventListener('pointerdown', () => this.sfx.unlock());
    window.addEventListener('blur', () => this.pause());
    document.addEventListener('visibilitychange', () => document.hidden && this.pause());
    void document.fonts?.load("15px 'JetBrains Mono Variable'");
    this.resize();
    this.showMenu();
    requestAnimationFrame((t) => this.frame(t));
  }

  // ---------- layout + rendering ----------

  private resize(): void {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.bg.resize(this.w, this.h);
    this.measureField();
  }

  /**
   * The sky spans the whole width. Beside the editor panel, targets above it land on
   * its top edge; on narrow screens the panel sits below the sky.
   */
  private measureField(): void {
    const field: PlayField = { left: HUD_RAIL_WIDTH, right: this.w - 16, ground: this.h - 46, panel: null };
    if (!this.panel.hidden) {
      const r = this.panel.getBoundingClientRect();
      if (r.left > this.w * 0.3) field.panel = { left: r.left, top: r.top };
      else field.ground = r.top - 50;
    }
    this.field = field;
  }

  private frame(ts: number): void {
    const dt = this.last ? Math.min(0.05, (ts - this.last) / 1000) : 0;
    this.last = ts;
    this.time += dt;
    const ctx = this.ctx;

    this.bg.update(dt, this.mode === 'play' ? 1.6 : 0.6);
    if (this.mode === 'play' && this.game) this.game.update(dt, this.field);
    this.fx.update(dt);

    ctx.save();
    if (this.fx.shake > 0) ctx.translate((Math.random() - 0.5) * this.fx.shake, (Math.random() - 0.5) * this.fx.shake);
    this.bg.draw(ctx, this.time);
    if (this.game) this.game.draw(ctx, this.field, this.time);
    else this.drawIdleShip(ctx);
    this.fx.draw(ctx);
    ctx.restore();
    this.fx.drawFlash(ctx, this.w, this.h);

    requestAnimationFrame((t) => this.frame(t));
  }

  private drawIdleShip(ctx: CanvasRenderingContext2D): void {
    const bob = Math.sin(this.time * 2) * 4;
    if (this.mode === 'intro') {
      const ship = shipPosition(this.field);
      drawShip(ctx, ship.x, ship.y + bob, 0, this.time);
    } else {
      drawShip(ctx, this.w / 2, this.h - 90 + bob, Math.sin(this.time * 0.7) * 0.12, this.time);
    }
  }

  private setMode(mode: Mode): void {
    this.mode = mode;
    document.body.className = `mode-${mode}`;
  }

  private showPanel(visible: boolean): void {
    this.panel.hidden = !visible;
    this.measureField();
  }

  // ---------- input ----------

  private onKey(e: KeyboardEvent): void {
    this.sfx.unlock();
    if (this.mode === 'play') {
      if (e.key === 'Escape') {
        e.preventDefault();
        this.pause();
        return;
      }
      if (e.repeat && e.key !== 'Backspace') {
        e.preventDefault();
        return;
      }
      this.game?.handleKey(e);
      return;
    }
    if (performance.now() < this.keysLockedUntil) {
      e.preventDefault();
      return;
    }
    if (e.key === 'Escape' && this.keys.escape) {
      e.preventDefault();
      this.keys.escape();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (e.key === 'm' || e.key === 'M') {
      this.setSound(!this.save.settings.sound);
      return;
    }
    const action = this.keys.keys?.[e.key];
    if (action) {
      e.preventDefault();
      action();
    }
  }

  private setSound(on: boolean, persist = true): void {
    this.save.settings.sound = on;
    this.sfx.enabled = on;
    this.hud.setSound(on);
    if (on) this.sfx.unlock();
    if (persist) writeSave(this.save);
  }

  // ---------- screens ----------

  private toMenuScene(): void {
    this.game = null;
    this.fx.clear();
    this.hud.show(false);
    this.showPanel(false);
    this.setMode('menu');
  }

  private showMenu(): void {
    this.toMenuScene();
    this.keys = renderMenu(this.screen, { start: () => this.showSections(), settings: () => this.showSettings() });
  }

  private showSettings(): void {
    this.toMenuScene();
    this.keys = renderSettings(this.screen, this.save.settings, {
      tempo: (t) => {
        this.save.settings.tempo = t;
        writeSave(this.save);
        this.showSettings();
      },
      sound: (on) => {
        this.setSound(on);
        this.showSettings();
      },
      back: () => this.showMenu(),
    });
  }

  private showSections(): void {
    this.toMenuScene();
    const { progress } = this.save;
    const cards = SECTIONS.map((section, i) => ({
      section,
      unlocked: isSectionUnlocked(SECTIONS, progress, i, this.unlockAll),
      stars: sectionStars(section, progress),
      lockedReason: i > 0 ? `${SECTIONS[i - 1].title} bölümünü bitirince açılır` : '',
    }));
    this.keys = renderSections(this.screen, cards, { pick: (i) => this.showLevels(i), back: () => this.showMenu() });
  }

  private showLevels(s: number): void {
    this.toMenuScene();
    const section = SECTIONS[s];
    const { progress } = this.save;
    const cards = section.levels.map((level, i) => ({
      level,
      unlocked: isLevelUnlocked(SECTIONS, progress, s, i, this.unlockAll),
      stars: progress.stars[level.id] ?? 0,
    }));
    this.keys = renderLevels(this.screen, section, cards, {
      pick: (i) => this.showIntro(s, i),
      back: () => this.showSections(),
    });
  }

  private showIntro(s: number, l: number): void {
    this.current = { s, l };
    const section = SECTIONS[s];
    const level = section.levels[l];
    this.game = null;
    this.fx.clear();
    this.hud.show(false);
    this.showPanel(true);
    this.setMode('intro');
    this.editor.load(section, level, new Set());
    this.output.load(section, level, new Set());
    this.keys = renderIntro(this.screen, section, level, {
      start: () => this.startLevel(),
      back: () => this.showLevels(s),
    });
  }

  private startLevel(): void {
    const { s, l } = this.current;
    const section = SECTIONS[s];
    const level = section.levels[l];
    this.sfx.unlock();
    (document.activeElement as HTMLElement | null)?.blur();
    this.screen.innerHTML = '';
    this.keys = {};
    this.fx.clear();
    this.showPanel(true);
    this.setMode('play');
    this.editor.load(section, level, new Set());
    this.output.load(section, level, new Set());
    this.hud.show(true);
    this.hud.setLevel(section.title, level.title);

    const game: Game = new Game(
      level,
      l,
      this.save.settings.tempo,
      {
        onFill: (line, x, y) =>
          this.flyLine(line, x, y, () => {
            if (this.game !== game) return;
            this.editor.fill(line, game.filledLines);
            this.output.update(game.filledLines, game.filledLines.size === game.total);
          }),
        onStats: (stats) => this.hud.setStats(stats),
        onEnd: (result) => this.finishLevel(result),
      },
      this.fx,
      this.sfx,
      this.ctx,
    );
    this.game = game;
    this.hud.setStats({ score: 0, wpm: 0, accuracy: 1, hull: MAX_HULL, filled: 0, total: game.total });
  }

  /** Flies the shot-down line from the sky into its slot in the editor. */
  private flyLine(lineIndex: number, x: number, y: number, done: () => void): void {
    const { s, l } = this.current;
    const code = SECTIONS[s].levels[l].lines[lineIndex].code;
    const to = this.editor.slotPoint(lineIndex);
    if (!to || this.fx.reduced) {
      done();
      return;
    }
    const fly = document.createElement('div');
    fly.className = 'fly';
    fly.textContent = code;
    fly.style.left = `${x}px`;
    fly.style.top = `${y - 10}px`;
    document.body.append(fly);
    const anim = fly.animate(
      [
        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
        { transform: `translate(${to.x - x}px, ${to.y - y}px) scale(0.92)`, opacity: 0.6 },
      ],
      { duration: FLY_MS, easing: 'cubic-bezier(.5, 0, .2, 1)' },
    );
    anim.onfinish = () => {
      fly.remove();
      done();
    };
  }

  private pause(): void {
    if (this.mode !== 'play' || !this.game || this.game.over) return;
    this.game.paused = true;
    this.setMode('pause');
    this.keys = renderPause(this.screen, {
      resume: () => this.resume(),
      restart: () => this.startLevel(),
      quit: () => this.showLevels(this.current.s),
    });
  }

  private resume(): void {
    if (!this.game) return;
    (document.activeElement as HTMLElement | null)?.blur();
    this.screen.innerHTML = '';
    this.keys = {};
    this.game.paused = false;
    this.setMode('play');
  }

  private finishLevel(result: GameEnd): void {
    const { s, l } = this.current;
    const section = SECTIONS[s];
    const level = section.levels[l];
    if (result.finished) {
      this.save.progress = recordStars(this.save.progress, level.id, result.stars);
      writeSave(this.save);
    }
    const hasNext = l + 1 < section.levels.length || s + 1 < SECTIONS.length;
    this.setMode('result');
    this.keys = renderResult(this.screen, section, level, result, hasNext, {
      retry: () => this.startLevel(),
      next: () => (l + 1 < section.levels.length ? this.showIntro(s, l + 1) : this.showIntro(s + 1, 0)),
      levels: () => this.showLevels(s),
    });
    // keys still being typed when the level ends must not press a button or shortcut
    const focused = document.activeElement as HTMLElement | null;
    focused?.blur();
    this.keysLockedUntil = performance.now() + 700;
    window.setTimeout(() => {
      if (this.mode === 'result') focused?.focus();
    }, 700);
  }
}

const app = new App();
app.boot();
// Dev builds expose the app so end-to-end scripts can read game state.
if (import.meta.env.DEV) (window as unknown as { __codbom: App }).__codbom = app;
