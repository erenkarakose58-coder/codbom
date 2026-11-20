import { MAX_HULL, type GameStats } from '../game/game';

const SOUND_ON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
const SOUND_OFF =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 9.5l5 5m0-5l-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';

const $ = (id: string) => document.getElementById(id)!;

export class Hud {
  private root = $('hud');
  private section = $('hud-section');
  private title = $('hud-title');
  private lines = $('hud-lines');
  private score = $('hud-score');
  private wpm = $('hud-wpm');
  private acc = $('hud-acc');
  private hull = $('hud-hull');
  readonly soundButton = $('btn-sound') as HTMLButtonElement;
  readonly pauseButton = $('btn-pause') as HTMLButtonElement;

  show(visible: boolean): void {
    this.root.hidden = !visible;
  }

  setLevel(sectionTitle: string, levelTitle: string): void {
    this.section.textContent = sectionTitle;
    this.title.textContent = levelTitle;
  }

  setStats(s: GameStats): void {
    this.score.textContent = String(s.score);
    this.wpm.textContent = String(s.wpm);
    this.acc.textContent = `${Math.round(s.accuracy * 100)}%`;
    this.lines.textContent = `${s.filled} / ${s.total} satır`;
    const pips = Array.from({ length: MAX_HULL }, (_, i) => `<i class="${i < s.hull ? '' : 'off'}"></i>`).join('');
    if (this.hull.innerHTML !== pips) this.hull.innerHTML = pips;
  }

  setSound(enabled: boolean): void {
    this.soundButton.innerHTML = enabled ? SOUND_ON : SOUND_OFF;
    this.soundButton.setAttribute('aria-pressed', String(enabled));
    this.soundButton.title = enabled ? 'Sesi kapat' : 'Sesi aç';
  }
}
