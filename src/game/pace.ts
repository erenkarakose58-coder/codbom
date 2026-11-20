export type Tempo = 'slow' | 'normal' | 'fast';

export const TEMPOS: Record<Tempo, { label: string; wpm: number }> = {
  slow: { label: 'Yavaş', wpm: 10 },
  normal: { label: 'Normal', wpm: 20 },
  fast: { label: 'Hızlı', wpm: 35 },
};

export const MAX_ON_SCREEN = 3;
/** Seconds to read a line before typing it. */
const READ_TIME = 4;
/** A line falls this many times longer than it takes to type it. */
const FALL_FACTOR = 2.2;
/** Each later level in a section is this much faster. */
const LEVEL_STEP = 0.05;

/** Typing speed the tempo is tuned for, in characters per second. */
export function charsPerSecond(tempo: Tempo, levelIndex: number): number {
  return ((TEMPOS[tempo].wpm * 5) / 60) * (1 + LEVEL_STEP * levelIndex);
}

/** Seconds a line of `chars` characters takes to fall from the top to the ground. */
export function fallSeconds(chars: number, tempo: Tempo, levelIndex: number): number {
  return READ_TIME + FALL_FACTOR * (chars / charsPerSecond(tempo, levelIndex));
}

/** Seconds to wait after spawning a line of `chars` characters before the next spawn. */
export function spawnGapSeconds(chars: number, tempo: Tempo, levelIndex: number): number {
  return chars / charsPerSecond(tempo, levelIndex);
}
