import type { Tempo } from './game/pace';
import type { Progress } from './progress';

export interface Settings {
  tempo: Tempo;
  sound: boolean;
}

export interface SaveData {
  progress: Progress;
  settings: Settings;
}

const KEY = 'codbom:v1';
const TEMPOS: Tempo[] = ['slow', 'normal', 'fast'];

function defaults(): SaveData {
  return { progress: { stars: {} }, settings: { tempo: 'slow', sound: true } };
}

/** Reads saved progress and settings. Storage can be blocked or corrupt, so fall back to defaults. */
export function loadSave(): SaveData {
  const data = defaults();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return data;
    const parsed = JSON.parse(raw);
    const stars = parsed?.progress?.stars;
    if (stars && typeof stars === 'object') {
      for (const [id, value] of Object.entries(stars)) {
        if (typeof value === 'number' && value > 0 && value <= 3) data.progress.stars[id] = value;
      }
    }
    if (TEMPOS.includes(parsed?.settings?.tempo)) data.settings.tempo = parsed.settings.tempo;
    if (typeof parsed?.settings?.sound === 'boolean') data.settings.sound = parsed.settings.sound;
  } catch {
    // ignore: private mode or corrupt data
  }
  return data;
}

export function writeSave(data: SaveData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // ignore: storage blocked
  }
}
