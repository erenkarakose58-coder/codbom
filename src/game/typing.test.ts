import { describe, expect, it } from 'vitest';
import { backspace, candidates, createTyping, press, prune, type TypingTarget } from './typing';

const h1: TypingTarget = { id: 1, text: '<h1>Hi</h1>', y: 100 };
const p: TypingTarget = { id: 2, text: '<p>Yo</p>', y: 200 };
const log: TypingTarget = { id: 3, text: 'let a = 1;', y: 50 };

function typeAll(chars: string, targets: TypingTarget[]) {
  let state = createTyping();
  const outcomes = [];
  for (const ch of chars) {
    const r = press(state, ch, targets);
    state = r.state;
    outcomes.push(r.outcome);
  }
  return { state, outcomes };
}

describe('typing', () => {
  it('hits a target when its first character is typed', () => {
    const { state, outcome } = press(createTyping(), 'l', [h1, log]);
    expect(outcome).toEqual({ kind: 'hit', aimId: 3, candidateIds: [3], completedId: null });
    expect(state.buffer).toBe('l');
  });

  it('misses and keeps the buffer when no target matches', () => {
    const start = press(createTyping(), 'l', [log]).state;
    const { state, outcome } = press(start, 'x', [log]);
    expect(outcome).toEqual({ kind: 'miss' });
    expect(state.buffer).toBe('l');
  });

  it('keeps every matching target as a candidate and aims at the lowest one', () => {
    const { outcome } = press(createTyping(), '<', [h1, p]);
    expect(outcome).toMatchObject({ kind: 'hit', aimId: 2 });
    if (outcome.kind === 'hit') expect(outcome.candidateIds.sort()).toEqual([1, 2]);
  });

  it('narrows candidates as more characters are typed', () => {
    const { outcomes } = typeAll('<h', [h1, p]);
    expect(outcomes[1]).toEqual({ kind: 'hit', aimId: 1, candidateIds: [1], completedId: null });
  });

  it('treats a character only valid for a dropped candidate as a miss', () => {
    const { state, outcomes } = typeAll('<hp', [h1, p]);
    expect(outcomes[2]).toEqual({ kind: 'miss' });
    expect(state.buffer).toBe('<h');
  });

  it('completes a target and clears the buffer', () => {
    const { state, outcomes } = typeAll('<p>Yo</p>', [h1, p]);
    expect(outcomes.at(-1)).toEqual({ kind: 'hit', aimId: 2, candidateIds: [2], completedId: 2 });
    expect(state.buffer).toBe('');
  });

  it('is case sensitive', () => {
    const { outcome } = press(createTyping(), 'L', [log]);
    expect(outcome).toEqual({ kind: 'miss' });
  });

  it('matches spaces like any other character', () => {
    const { state, outcomes } = typeAll('let ', [log]);
    expect(outcomes.every((o) => o.kind === 'hit')).toBe(true);
    expect(state.buffer).toBe('let ');
  });

  it('backspace removes the last character and widens candidates again', () => {
    const narrowed = typeAll('<h', [h1, p]).state;
    const state = backspace(narrowed);
    expect(state.buffer).toBe('<');
    expect(candidates(state, [h1, p]).map((t) => t.id).sort()).toEqual([1, 2]);
  });

  it('has no candidates while the buffer is empty', () => {
    expect(candidates(createTyping(), [h1, p])).toEqual([]);
  });

  it('prune clears the buffer when its targets are gone', () => {
    const locked = typeAll('<h', [h1, p]).state;
    expect(prune(locked, [p]).buffer).toBe('');
    expect(prune(locked, [h1, p]).buffer).toBe('<h');
  });
});
