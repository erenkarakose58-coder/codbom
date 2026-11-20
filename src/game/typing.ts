/**
 * Prefix targeting. Typed characters collect in a buffer; every target whose text
 * starts with the buffer is a candidate, and shots go to the lowest candidate
 * (the one closest to the ground). Pure functions, no DOM.
 */

export interface TypingTarget {
  id: number;
  text: string;
  /** Vertical position; larger means closer to the ground. */
  y: number;
}

export interface TypingState {
  buffer: string;
}

export type KeyOutcome =
  | { kind: 'hit'; aimId: number; candidateIds: number[]; completedId: number | null }
  | { kind: 'miss' };

export function createTyping(): TypingState {
  return { buffer: '' };
}

function matching<T extends TypingTarget>(buffer: string, targets: T[]): T[] {
  return targets.filter((t) => t.text.startsWith(buffer));
}

export function candidates<T extends TypingTarget>(state: TypingState, targets: T[]): T[] {
  return state.buffer === '' ? [] : matching(state.buffer, targets);
}

export function press(
  state: TypingState,
  ch: string,
  targets: TypingTarget[],
): { state: TypingState; outcome: KeyOutcome } {
  const next = state.buffer + ch;
  const cands = matching(next, targets);
  if (cands.length === 0) return { state, outcome: { kind: 'miss' } };

  const lowest = (list: TypingTarget[]) => list.reduce((a, b) => (b.y > a.y ? b : a));
  const done = cands.filter((t) => t.text === next);
  const completed = done.length > 0 ? lowest(done) : null;
  const aim = completed ?? lowest(cands);

  return {
    state: { buffer: completed ? '' : next },
    outcome: {
      kind: 'hit',
      aimId: aim.id,
      candidateIds: cands.map((t) => t.id),
      completedId: completed ? completed.id : null,
    },
  };
}

export function backspace(state: TypingState): TypingState {
  return { buffer: state.buffer.slice(0, -1) };
}

/** Clears the buffer once no target matches it any more (e.g. the target landed). */
export function prune(state: TypingState, targets: TypingTarget[]): TypingState {
  if (state.buffer === '' || matching(state.buffer, targets).length > 0) return state;
  return createTyping();
}
