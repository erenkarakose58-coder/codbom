import { describe, expect, it } from 'vitest';
import { groundAt, shipPosition, type PlayField } from './game';

const field: PlayField = { left: 100, right: 1400, ground: 850, panel: { left: 700, top: 480 } };

describe('groundAt', () => {
  it('lands targets left of the editor on the ground', () => {
    expect(groundAt(field, 300, 200)).toBe(850);
  });

  it('lands targets above the editor on its top edge', () => {
    expect(groundAt(field, 1000, 200)).toBe(472);
  });

  it('treats a plate that overhangs the editor as above it', () => {
    expect(groundAt(field, 640, 200)).toBe(472);
  });

  it('uses the ground everywhere when the editor is not beside the sky', () => {
    expect(groundAt({ ...field, panel: null }, 1000, 200)).toBe(850);
  });
});

describe('shipPosition', () => {
  it('centres the ship in the open ground left of the editor', () => {
    expect(shipPosition(field).x).toBe(400);
  });
});
