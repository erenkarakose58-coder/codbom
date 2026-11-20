export const POINTS_PER_CHAR = 10;
export const POINTS_PER_LINE = 50;
export const ACCURACY_FOR_STAR = 0.9;

export function accuracy(correct: number, wrong: number): number {
  const total = correct + wrong;
  return total === 0 ? 1 : correct / total;
}

/** Words per minute, counting five correct characters as one word. */
export function wpm(correctChars: number, seconds: number): number {
  if (seconds <= 0) return 0;
  return Math.round(correctChars / 5 / (seconds / 60));
}

export interface RunResult {
  finished: boolean;
  correct: number;
  wrong: number;
  damage: number;
}

/** One star for finishing, one for >= 90% accuracy, one for taking no damage. */
export function stars(run: RunResult): number {
  if (!run.finished) return 0;
  let count = 1;
  if (accuracy(run.correct, run.wrong) >= ACCURACY_FOR_STAR) count++;
  if (run.damage === 0) count++;
  return count;
}
