import type { Line } from '../content/types';

/** Source text of the program so far: given lines plus the falling lines already filled. */
export function assemble(lines: Line[], filled: ReadonlySet<number>): string {
  return lines
    .filter((line, i) => !line.falls || filled.has(i))
    .map((line) => '  '.repeat(line.indent ?? 0) + line.code)
    .join('\n');
}

const BASE_STYLE = `
  html { color-scheme: light; }
  body { margin: 0; padding: 14px 16px; font: 16px/1.5 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: #1d1b2a; background: #fff; }
  img { max-width: 120px; display: block; }
`;

/** Links inside the preview must not navigate the frame away. */
const NAV_GUARD = `document.addEventListener('click', function (e) {
  var a = e.target && e.target.closest ? e.target.closest('a') : null;
  if (a) e.preventDefault();
});`;

function page(head: string, body: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><style>${BASE_STYLE}</style>${head}</head><body>${body}</body></html>`;
}

export function buildHtmlDoc(html: string): string {
  return page('', `${html}<script>${NAV_GUARD}</script>`);
}

export function buildCssDoc(html: string, css: string): string {
  return page(`<style>${css.replace(/<\/style/gi, '<\\/style')}</style>`, `${html}<script>${NAV_GUARD}</script>`);
}

/**
 * The bridge replaces console.log/error and reports uncaught errors to the parent
 * window with postMessage, tagged with runId so stale runs can be ignored.
 */
function consoleBridge(runId: string): string {
  return `(function () {
  var RUN = ${JSON.stringify(runId)};
  function fmt(v) {
    if (typeof v === 'string') return v;
    try { var s = JSON.stringify(v); return s === undefined ? String(v) : s; } catch (e) { return String(v); }
  }
  function send(type, args) {
    parent.postMessage({ codbom: RUN, type: type, text: Array.prototype.map.call(args, fmt).join(' ') }, '*');
  }
  console.log = function () { send('log', arguments); };
  console.info = console.log;
  console.warn = function () { send('warn', arguments); };
  console.error = function () { send('error', arguments); };
  window.addEventListener('error', function (e) { send('error', [e.message]); });
})();`;
}

export function buildJsDoc(js: string, runId: string): string {
  const program = js.replace(/<\/script/gi, '<\\/script');
  const done = `parent.postMessage({ codbom: ${JSON.stringify(runId)}, type: 'done' }, '*');`;
  return page('', `<script>${consoleBridge(runId)}</script><script>${program}</script><script>${done}</script>`);
}
