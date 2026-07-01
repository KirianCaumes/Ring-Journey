import { computeProgress, findCurrentStage } from '../progress/progressEngine';
import { MILEPOSTS, STAGES, TOTAL_KM } from '../data/mileposts';

describe('computeProgress', () => {
  it('starts at Bag End with zero progress', () => {
    const r = computeProgress(0);
    expect(r.walkedKm).toBe(0);
    expect(r.overallPct).toBe(0);
    expect(r.currentStage.stage).toBe(1);
    expect(r.stageProgressKm).toBe(0);
    expect(r.stagePct).toBe(0);
    expect(r.isComplete).toBe(false);
    expect(r.isOvershoot).toBe(false);
    expect(r.lastPassed?.id).toBe(MILEPOSTS[0].id);
    expect(r.next).not.toBeNull();
    expect(r.next!.absKm).toBeGreaterThan(0);
  });

  it.each([
    [737, 2],
    [1472, 3],
    [2094, 4],
  ])('treats cumulative boundary %p as the start of the next stage', (km, stage) => {
    const r = computeProgress(km);
    expect(r.currentStage.stage).toBe(stage);
    expect(r.stageProgressKm).toBe(0);
    expect(r.stagePct).toBe(0);
    expect(r.overallPct).toBeCloseTo(km / TOTAL_KM, 5);
  });

  it('reports completion at Mount Doom', () => {
    const r = computeProgress(TOTAL_KM);
    expect(r.walkedKm).toBe(TOTAL_KM);
    expect(r.overallPct).toBe(1);
    expect(r.isComplete).toBe(true);
    expect(r.isOvershoot).toBe(false);
    expect(r.currentStage.stage).toBe(4);
    expect(r.next).toBeNull();
    expect(r.distanceToNextKm).toBeNull();
    expect(r.segmentPct).toBe(1);
    expect(r.lastPassed?.id).toBe(MILEPOSTS[MILEPOSTS.length - 1].id);
  });

  it('clamps overshoot but flags it', () => {
    const r = computeProgress(TOTAL_KM + 500);
    expect(r.walkedKm).toBe(TOTAL_KM);
    expect(r.isOvershoot).toBe(true);
    expect(r.isComplete).toBe(true);
    expect(r.next).toBeNull();
  });

  it('clamps negative / NaN input to zero without throwing', () => {
    expect(computeProgress(-50).walkedKm).toBe(0);
    expect(computeProgress(NaN).walkedKm).toBe(0);
    expect(computeProgress(Infinity).walkedKm).toBe(TOTAL_KM);
  });

  it('places the marker correctly mid-segment', () => {
    // find the first pair of consecutive mileposts with a real gap
    let a = 0;
    while (a < MILEPOSTS.length - 1 && MILEPOSTS[a + 1].absKm <= MILEPOSTS[a].absKm) {
      a += 1;
    }
    const lo = MILEPOSTS[a].absKm;
    const hi = MILEPOSTS[a + 1].absKm;
    const mid = (lo + hi) / 2;
    const r = computeProgress(mid);
    expect(r.lastPassed!.absKm).toBe(lo);
    expect(r.next!.absKm).toBe(hi);
    expect(r.segmentPct).toBeCloseTo(0.5, 5);
    expect(r.distanceToNextKm).toBeCloseTo(hi - mid, 1);
  });

  it('keeps overallPct, stagePct and segmentPct within [0,1] across the route', () => {
    for (let km = 0; km <= TOTAL_KM; km += 37) {
      const r = computeProgress(km);
      for (const v of [r.overallPct, r.stagePct, r.segmentPct]) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe('findCurrentStage', () => {
  it('maps distances to the right stage', () => {
    expect(findCurrentStage(0, STAGES).stage).toBe(1);
    expect(findCurrentStage(500, STAGES).stage).toBe(1);
    expect(findCurrentStage(1000, STAGES).stage).toBe(2);
    expect(findCurrentStage(1800, STAGES).stage).toBe(3);
    expect(findCurrentStage(2500, STAGES).stage).toBe(4);
  });
});
