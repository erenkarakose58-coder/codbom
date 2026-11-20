export interface Progress {
  /** Best stars per level id. A level with 1+ stars is finished. */
  stars: Record<string, number>;
}

interface SectionLike {
  levels: { id: string }[];
}

const finished = (progress: Progress, levelId: string) => (progress.stars[levelId] ?? 0) > 0;

export function isSectionUnlocked(
  sections: SectionLike[],
  progress: Progress,
  sectionIndex: number,
  unlockAll = false,
): boolean {
  if (unlockAll || sectionIndex === 0) return true;
  return sections[sectionIndex - 1].levels.every((l) => finished(progress, l.id));
}

export function isLevelUnlocked(
  sections: SectionLike[],
  progress: Progress,
  sectionIndex: number,
  levelIndex: number,
  unlockAll = false,
): boolean {
  if (unlockAll) return true;
  if (!isSectionUnlocked(sections, progress, sectionIndex)) return false;
  if (levelIndex === 0) return true;
  return finished(progress, sections[sectionIndex].levels[levelIndex - 1].id);
}

export function recordStars(progress: Progress, levelId: string, stars: number): Progress {
  if (stars <= 0 || stars <= (progress.stars[levelId] ?? 0)) return progress;
  return { ...progress, stars: { ...progress.stars, [levelId]: stars } };
}

export function sectionStars(section: SectionLike, progress: Progress): number {
  return section.levels.reduce((sum, l) => sum + (progress.stars[l.id] ?? 0), 0);
}
