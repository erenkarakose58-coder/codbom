import { describe, expect, it } from 'vitest';
import { charsPerSecond, fallSeconds, spawnGapSeconds } from './pace';

describe('pace', () => {
  it('targets 10 words per minute on the slow tempo', () => {
    expect(charsPerSecond('slow', 0)).toBeCloseTo(50 / 60);
  });

  it('lets a typist at tempo speed finish two lines before the second one lands', () => {
    for (const tempo of ['slow', 'normal', 'fast'] as const) {
      for (const chars of [5, 20, 40]) {
        const typeTime = chars / charsPerSecond(tempo, 0);
        expect(fallSeconds(chars, tempo, 0)).toBeGreaterThanOrEqual(2 * typeTime);
      }
    }
  });

  it('drops long lines slower than short ones', () => {
    expect(fallSeconds(30, 'normal', 0)).toBeGreaterThan(fallSeconds(10, 'normal', 0));
  });

  it('drops lines faster on faster tempos', () => {
    expect(fallSeconds(20, 'slow', 0)).toBeGreaterThan(fallSeconds(20, 'normal', 0));
    expect(fallSeconds(20, 'normal', 0)).toBeGreaterThan(fallSeconds(20, 'fast', 0));
  });

  it('speeds up a little on later levels', () => {
    expect(fallSeconds(20, 'slow', 4)).toBeLessThan(fallSeconds(20, 'slow', 0));
    expect(fallSeconds(20, 'slow', 4)).toBeGreaterThan(fallSeconds(20, 'slow', 0) * 0.7);
  });

  it('waits about as long as typing the previous line before spawning the next', () => {
    const typeTime = 20 / charsPerSecond('normal', 0);
    expect(spawnGapSeconds(20, 'normal', 0)).toBeCloseTo(typeTime);
  });
});
