import { describe, expect, it } from 'vitest';
import type { Line } from '../content/types';
import { assemble, buildCssDoc, buildHtmlDoc, buildJsDoc } from './documents';

const lines: Line[] = [
  { code: '<ul>', falls: false, explain: 'liste açılır' },
  { code: '<li>Mars</li>', indent: 1, falls: true, explain: 'madde bir' },
  { code: '<li>Venus</li>', indent: 1, falls: true, explain: 'madde iki' },
  { code: '</ul>', falls: false, explain: 'liste kapanır' },
];

describe('assemble', () => {
  it('keeps given lines and leaves out falling lines that are not filled yet', () => {
    expect(assemble(lines, new Set([2]))).toBe('<ul>\n  <li>Venus</li>\n</ul>');
  });

  it('builds the whole program once every line is filled', () => {
    expect(assemble(lines, new Set([1, 2]))).toBe(
      '<ul>\n  <li>Mars</li>\n  <li>Venus</li>\n</ul>',
    );
  });
});

describe('buildHtmlDoc', () => {
  it('wraps the code in a full document', () => {
    const doc = buildHtmlDoc('<h1>Hi</h1>');
    expect(doc.startsWith('<!doctype html>')).toBe(true);
    expect(doc).toContain('<body><h1>Hi</h1>');
  });
});

describe('buildCssDoc', () => {
  it('applies the stylesheet to the locked HTML', () => {
    const doc = buildCssDoc('<p>Hi</p>', 'p { color: red; }');
    expect(doc).toMatch(/<style>p \{ color: red; \}<\/style>[\s\S]*<body><p>Hi<\/p>/);
  });
});

describe('buildJsDoc', () => {
  it('installs the console bridge before the program runs', () => {
    const doc = buildJsDoc('console.log(1);', 'run-7');
    const bridge = doc.indexOf('run-7');
    const program = doc.indexOf('console.log(1);');
    expect(bridge).toBeGreaterThan(-1);
    expect(program).toBeGreaterThan(bridge);
  });

  it('cannot be closed early by a script tag inside the program', () => {
    const doc = buildJsDoc('console.log("</script>");', 'run-1');
    expect(doc).not.toContain('"</script>"');
    expect(doc).toContain('"<\\/script>"');
  });
});
