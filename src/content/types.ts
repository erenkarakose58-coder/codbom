export type SectionId = 'html' | 'css' | 'js';

/** One line of a level's program. */
export interface Line {
  /** The code exactly as the player types it (no leading indentation). */
  code: string;
  /** Indentation depth shown in the editor (2 spaces per step). */
  indent?: number;
  /** true: the line starts blank and falls as a target. false: it is part of the given skeleton. */
  falls: boolean;
  /** One short Turkish sentence explaining what the line does. */
  explain: string;
}

export interface Level {
  id: string;
  title: string;
  /** One sentence shown before the level starts. */
  intro: string;
  /** CSS levels only: the locked HTML the stylesheet applies to. */
  html?: string;
  lines: Line[];
}

export interface Section {
  id: SectionId;
  title: string;
  tagline: string;
  /** highlight.js language used in the editor. */
  lang: 'xml' | 'css' | 'javascript';
  /** File name shown on the editor tab. */
  file: string;
  levels: Level[];
}
