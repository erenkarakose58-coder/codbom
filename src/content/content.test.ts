import { describe, expect, it } from 'vitest';
import { SECTIONS } from './index';

const allLevels = SECTIONS.flatMap((s) => s.levels.map((l) => ({ section: s, level: l })));

describe('content', () => {
  it('has the HTML, CSS and JS sections in order', () => {
    expect(SECTIONS.map((s) => s.id)).toEqual(['html', 'css', 'js']);
  });

  it('has five levels in every section', () => {
    for (const s of SECTIONS) expect(s.levels).toHaveLength(5);
  });

  it('uses unique level ids', () => {
    const ids = allLevels.map(({ level }) => level.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(allLevels.map(({ level }) => [level.id, level]))(
    '%s has 3-7 lines and 2-5 falling lines',
    (_id, level) => {
      expect(level.lines.length).toBeGreaterThanOrEqual(3);
      expect(level.lines.length).toBeLessThanOrEqual(7);
      const falling = level.lines.filter((l) => l.falls).length;
      expect(falling).toBeGreaterThanOrEqual(2);
      expect(falling).toBeLessThanOrEqual(5);
    },
  );

  it.each(allLevels.map(({ level }) => [level.id, level]))(
    '%s has typeable falling lines',
    (_id, level) => {
      for (const line of level.lines.filter((l) => l.falls)) {
        // printable ASCII only, no dead keys on a Turkish Q keyboard
        expect(line.code).toMatch(/^[\x20-\x7e]+$/);
        expect(line.code).not.toMatch(/[`^~]/);
        expect(line.code).toBe(line.code.trim());
        expect(line.code).not.toMatch(/ {2}/);
      }
    },
  );

  it.each(allLevels.map(({ level }) => [level.id, level]))(
    '%s has no duplicate falling lines',
    (_id, level) => {
      const codes = level.lines.filter((l) => l.falls).map((l) => l.code);
      expect(new Set(codes).size).toBe(codes.length);
    },
  );

  it.each(allLevels.map(({ level }) => [level.id, level]))(
    '%s explains every line',
    (_id, level) => {
      for (const line of level.lines) expect(line.explain.trim().length).toBeGreaterThan(8);
    },
  );

  it('gives every CSS level locked HTML', () => {
    const css = SECTIONS.find((s) => s.id === 'css')!;
    for (const level of css.levels) expect(level.html?.trim().length).toBeGreaterThan(0);
  });

  it('runs every finished JS program without throwing', () => {
    const js = SECTIONS.find((s) => s.id === 'js')!;
    for (const level of js.levels) {
      const source = level.lines.map((l) => l.code).join('\n');
      const logs: unknown[] = [];
      const fakeConsole = { log: (...a: unknown[]) => logs.push(a) };
      expect(() => new Function('console', source)(fakeConsole)).not.toThrow();
      expect(logs.length).toBeGreaterThan(0);
    }
  });
});
