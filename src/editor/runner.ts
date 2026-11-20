import type { Level, Section } from '../content/types';
import { assemble, buildCssDoc, buildHtmlDoc, buildJsDoc } from './documents';
import { escapeHtml } from './editor';

const EMPTY_PREVIEW =
  '<p style="color:#8a7fae;font-style:italic;margin-top:8px">Vurduğun satırlar burada bir sayfaya dönüşecek.</p>';

/**
 * The output pane. HTML and CSS levels show a live page preview that updates on every
 * filled line. JS levels show a console and run once the program is complete.
 */
export class Output {
  private section: Section | null = null;
  private level: Level | null = null;
  private frame: HTMLIFrameElement | null = null;
  private consoleEl: HTMLElement | null = null;
  private runFrame: HTMLIFrameElement | null = null;
  private runId = '';
  private runCount = 0;
  private rows = 0;

  constructor(private readonly root: HTMLElement) {
    window.addEventListener('message', this.onMessage);
  }

  load(section: Section, level: Level, filled: ReadonlySet<number>): void {
    this.section = section;
    this.level = level;
    this.root.innerHTML = '';
    this.frame = null;
    this.consoleEl = null;
    this.runFrame = null;
    this.runId = '';

    if (section.id === 'js') {
      this.consoleEl = document.createElement('div');
      this.consoleEl.className = 'console';
      this.consoleEl.setAttribute('role', 'log');
      this.root.append(this.consoleEl);
    } else {
      this.frame = this.makeFrame('Sayfa önizlemesi');
      this.root.append(this.frame);
    }
    this.update(filled, false);
  }

  private makeFrame(title: string): HTMLIFrameElement {
    const frame = document.createElement('iframe');
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.setAttribute('tabindex', '-1');
    frame.title = title;
    return frame;
  }

  update(filled: ReadonlySet<number>, complete: boolean): void {
    const { section, level } = this;
    if (!section || !level) return;
    const code = assemble(level.lines, filled);

    if (section.id === 'html' && this.frame) {
      this.frame.srcdoc = buildHtmlDoc(filled.size > 0 ? code : EMPTY_PREVIEW);
    }
    if (section.id === 'css' && this.frame) this.frame.srcdoc = buildCssDoc(level.html ?? '', code);
    if (section.id === 'js' && this.consoleEl) {
      if (complete) this.run(code);
      else {
        const total = level.lines.filter((l) => l.falls).length;
        this.consoleEl.innerHTML = `<div class="row placeholder">Program tamamlanınca burada çalışacak. (${filled.size}/${total} satır)</div>`;
      }
    }
  }

  private run(code: string): void {
    if (!this.consoleEl) return;
    this.runFrame?.remove();
    this.runId = `run-${++this.runCount}`;
    this.rows = 0;
    this.consoleEl.innerHTML = '';
    const frame = this.makeFrame('Program çalıştırıcı');
    frame.style.display = 'none';
    frame.srcdoc = buildJsDoc(code, this.runId);
    this.runFrame = frame;
    this.root.append(frame);
  }

  private onMessage = (e: MessageEvent): void => {
    const data = e.data as { codbom?: string; type?: string; text?: string } | null;
    if (!data || data.codbom !== this.runId || !this.consoleEl) return;
    if (this.runFrame && e.source !== this.runFrame.contentWindow) return;
    if (data.type === 'done') {
      if (this.rows === 0) this.consoleEl.innerHTML = '<div class="row placeholder">(çıktı yok)</div>';
      return;
    }
    const row = document.createElement('div');
    row.className = `row ${data.type === 'error' ? 'error' : data.type === 'warn' ? 'warn' : ''}`;
    row.innerHTML = escapeHtml(data.text ?? '');
    this.consoleEl.append(row);
    this.rows++;
  };
}
