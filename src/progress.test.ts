import { describe, expect, it } from 'vitest';
import { isLevelUnlocked, isSectionUnlocked, recordStars, sectionStars, type Progress } from './progress';

const sections = [
  { levels: [{ id: 'a1' }, { id: 'a2' }] },
  { levels: [{ id: 'b1' }, { id: 'b2' }] },
];
const none: Progress = { stars: {} };

describe('unlocking', () => {
  it('opens the first level of the first section from the start', () => {
    expect(isSectionUnlocked(sections, none, 0)).toBe(true);
    expect(isLevelUnlocked(sections, none, 0, 0)).toBe(true);
  });

  it('opens a level once the one before it is finished', () => {
    expect(isLevelUnlocked(sections, none, 0, 1)).toBe(false);
    expect(isLevelUnlocked(sections, { stars: { a1: 1 } }, 0, 1)).toBe(true);
  });

  it('opens a section once every level of the section before it is finished', () => {
    expect(isSectionUnlocked(sections, { stars: { a1: 3 } }, 1)).toBe(false);
    const done: Progress = { stars: { a1: 3, a2: 1 } };
    expect(isSectionUnlocked(sections, done, 1)).toBe(true);
    expect(isLevelUnlocked(sections, done, 1, 0)).toBe(true);
  });

  it('keeps levels of a locked section closed', () => {
    expect(isLevelUnlocked(sections, none, 1, 0)).toBe(false);
  });

  it('opens everything when unlockAll is set', () => {
    expect(isSectionUnlocked(sections, none, 1, true)).toBe(true);
    expect(isLevelUnlocked(sections, none, 1, 1, true)).toBe(true);
  });
});

describe('recordStars', () => {
  it('keeps the best result for a level', () => {
    const once = recordStars(none, 'a1', 2);
    expect(recordStars(once, 'a1', 1).stars.a1).toBe(2);
    expect(recordStars(once, 'a1', 3).stars.a1).toBe(3);
  });

  it('does not record a failed run', () => {
    expect(recordStars(none, 'a1', 0).stars.a1).toBeUndefined();
  });
});

describe('sectionStars', () => {
  it('adds up the best stars of every level in a section', () => {
    expect(sectionStars(sections[0], { stars: { a1: 3, a2: 2, b1: 1 } })).toBe(5);
  });
});
