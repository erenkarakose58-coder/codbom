import hljs from 'highlight.js/lib/core';
import css from 'highlight.js/lib/languages/css';
import javascript from 'highlight.js/lib/languages/javascript';
import xml from 'highlight.js/lib/languages/xml';
import type { Level, Section } from '../content/types';

hljs.registerLanguage('xml', xml);
hljs.registerLanguage('css', css);
hljs.registerLanguage('javascript', javascript);

/** Blank slots hint at the line's length but never force the editor to scroll sideways. */
const MAX_BLANK_CH = 32;

export function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function highlight(code: string, lang: Section['lang']): string {
  return hljs.highlight(code, { language: lang, ignoreIllegals: true }).value;
}

/** The code editor: line numbers, given lines, blank slots that fill as lines are shot down. */
export class Editor {
  private section: Section | null = null;
  private level: Level | null = null;
  private filled: ReadonlySet<number> = new Set();
  private tab: 'main' | 'html' = 'main';
  private rows: HTMLElement[] = [];

  constructor(
    private readonly tabsEl: HTMLElement,
    private readonly codeEl: HTMLElement,
    private readonly hintEl: HTMLElement,
  ) {}

  load(section: Section, level: Level, filled: ReadonlySet<number>): void {
    this.section = section;
    this.level = level;
    this.filled = filled;
    this.tab = 'main';
    this.render();
    this.setHint(`<span class="bulb">✦</span><span><b>${escapeHtml(level.title)}</b> · ${escapeHtml(level.intro)}</span>`);
  }

  private render(): void {
    const { section, level } = this;
    if (!section || !level) return;

    const tabs = [`<button type="button" class="tab ${this.tab === 'main' ? 'active' : ''}" data-tab="main">${section.file}</button>`];
    if (level.html) {
      tabs.push(
        `<button type="button" class="tab ${this.tab === 'html' ? 'active' : ''}" data-tab="html">index.html<span class="lock" aria-label="kilitli">🔒</span></button>`,
      );
    }
    this.tabsEl.innerHTML = tabs.join('');
    this.tabsEl.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((b) =>
      b.addEventListener('click', () => {
        this.tab = b.dataset.tab === 'html' ? 'html' : 'main';
        this.render();
      }),
    );

    this.codeEl.innerHTML = '';
    this.rows = [];
    if (this.tab === 'html' && level.html) {
      level.html.split('\n').forEach((code, i) => {
        const row = this.row(i, `<span class="src">${highlight(code, 'xml')}</span>`, 'given');
        this.codeEl.append(row);
      });
      return;
    }
    level.lines.forEach((line, i) => {
      const indent = '  '.repeat(line.indent ?? 0);
      const shown = !line.falls || this.filled.has(i);
      const body = shown
        ? highlight(line.code, section.lang)
        : `<span class="blank" style="width:${Math.min(line.code.length, MAX_BLANK_CH)}ch" aria-label="boş satır"></span>`;
      const row = this.row(i, `<span class="src">${indent}${body}</span>`, line.falls ? (shown ? 'filled' : 'empty') : 'given');
      this.rows.push(row);
      this.codeEl.append(row);
    });
  }

  private row(i: number, inner: string, kind: string): HTMLElement {
    const div = document.createElement('div');
    div.className = `ln ${kind}`;
    div.innerHTML = `<span class="num">${i + 1}</span>${inner}`;
    return div;
  }

  /** Where a flying line should land: the slot of that line, scrolled into view. */
  slotPoint(lineIndex: number): { x: number; y: number } | null {
    if (this.tab !== 'main') {
      this.tab = 'main';
      this.render();
    }
    const row = this.rows[lineIndex];
    if (!row) return null;
    row.scrollIntoView({ block: 'nearest' });
    const target = row.querySelector('.blank') ?? row.querySelector('.src');
    const rect = (target ?? row).getBoundingClientRect();
    return { x: rect.left, y: rect.top + rect.height / 2 };
  }

  /** Reveals a line that was shot down, with a short flash, and explains it. */
  fill(lineIndex: number, filled: ReadonlySet<number>): void {
    this.filled = filled;
    if (this.tab !== 'main') this.tab = 'main';
    this.render();
    const row = this.rows[lineIndex];
    if (row) {
      row.classList.add('just-filled');
      row.scrollIntoView({ block: 'nearest' });
    }
    this.explain(lineIndex);
  }

  explain(lineIndex: number): void {
    const line = this.level?.lines[lineIndex];
    if (!line) return;
    this.setHint(`<span class="bulb">💡</span><span><code>${escapeHtml(line.code)}</code> · ${escapeHtml(line.explain)}</span>`);
    this.hintEl.classList.remove('pop');
    void this.hintEl.offsetWidth; // restart the animation
    this.hintEl.classList.add('pop');
  }

  private setHint(html: string): void {
    this.hintEl.innerHTML = html;
  }
}
