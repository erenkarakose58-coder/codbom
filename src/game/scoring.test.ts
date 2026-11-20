import { describe, expect, it } from 'vitest';
import { accuracy, stars, wpm } from './scoring';

describe('accuracy', () => {
  it('is perfect before any key is typed', () => {
    expect(accuracy(0, 0)).toBe(1);
  });

  it('is the share of correct keystrokes', () => {
    expect(accuracy(9, 1)).toBeCloseTo(0.9);
  });
});

describe('wpm', () => {
  it('counts five correct characters as one word', () => {
    // 100 chars = 20 words in 2 minutes
    expect(wpm(100, 120)).toBe(10);
  });

  it('rounds to a whole number', () => {
    expect(wpm(53, 60)).toBe(11);
  });

  it('is zero when no time has passed', () => {
    expect(wpm(10, 0)).toBe(0);
  });
});

describe('stars', () => {
  const base = { finished: true, correct: 95, wrong: 5, damage: 0 };

  it('gives none when the level was not finished', () => {
    expect(stars({ ...base, finished: false })).toBe(0);
  });

  it('gives one for finishing', () => {
    expect(stars({ ...base, wrong: 50, damage: 2 })).toBe(1);
  });

  it('adds one for at least 90% accuracy', () => {
    expect(stars({ ...base, correct: 90, wrong: 10, damage: 2 })).toBe(2);
  });

  it('adds one for taking no damage', () => {
    expect(stars({ ...base, wrong: 50, damage: 0 })).toBe(2);
  });

  it('gives three for a clean, accurate finish', () => {
    expect(stars(base)).toBe(3);
  });
});
