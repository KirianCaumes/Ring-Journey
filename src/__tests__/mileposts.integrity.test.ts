import { MILEPOSTS, STAGES, TOTAL_KM } from '../data/mileposts';

describe('milepost dataset integrity', () => {
  it('has the four canonical stages with contiguous spans', () => {
    expect(STAGES.map(s => s.offsetKm)).toEqual([0, 737, 1472, 2094]);
    expect(STAGES.map(s => s.endKm)).toEqual([737, 1472, 2094, 2846]);
    // each stage starts exactly where the previous ended
    for (let i = 1; i < STAGES.length; i++) {
      expect(STAGES[i].offsetKm).toBe(STAGES[i - 1].endKm);
    }
    expect(TOTAL_KM).toBe(2846);
  });

  it('has a non-trivial number of mileposts with unique ids', () => {
    expect(MILEPOSTS.length).toBeGreaterThan(150);
    const ids = new Set(MILEPOSTS.map(m => m.id));
    expect(ids.size).toBe(MILEPOSTS.length);
    for (const m of MILEPOSTS) {
      expect(m.id).toMatch(/^s[1-4]-\d+$/);
    }
  });

  it('keeps absKm monotonic non-decreasing from 0 to TOTAL_KM', () => {
    expect(MILEPOSTS[0].absKm).toBe(0);
    expect(MILEPOSTS[MILEPOSTS.length - 1].absKm).toBe(TOTAL_KM);
    let prev = -1;
    for (const m of MILEPOSTS) {
      expect(typeof m.absKm).toBe('number');
      expect(m.absKm).toBeGreaterThanOrEqual(prev);
      prev = m.absKm;
    }
  });

  it('keeps every milepost within its stage span', () => {
    for (const m of MILEPOSTS) {
      const stage = STAGES.find(s => s.stage === m.stage)!;
      expect(stage).toBeDefined();
      expect(m.absKm).toBeGreaterThanOrEqual(stage.offsetKm);
      expect(m.absKm).toBeLessThanOrEqual(stage.endKm);
    }
  });

  it('marks landmarks with a known icon name and vice-versa', () => {
    const known = new Set([
      'ring', 'tree', 'house', 'tower', 'bridge', 'mountain', 'gate',
      'boat', 'pillars', 'marsh', 'eye', 'spider', 'volcano', 'sword',
    ]);
    for (const m of MILEPOSTS) {
      if (m.icon) {
        expect(known.has(m.icon)).toBe(true);
        expect(m.landmark).toBe(true);
      }
    }
    // the journey opens at Bag End and ends at Mount Doom
    expect(MILEPOSTS[0].icon).toBe('ring');
    expect(MILEPOSTS[MILEPOSTS.length - 1].icon).toBe('volcano');
  });

  it('never advances on backtracking (noAdvance) rows', () => {
    for (let i = 1; i < MILEPOSTS.length; i++) {
      if (MILEPOSTS[i].noAdvance) {
        expect(MILEPOSTS[i].absKm).toBe(MILEPOSTS[i - 1].absKm);
      }
    }
  });
});
