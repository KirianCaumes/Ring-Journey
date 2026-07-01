import { shouldCelebrate } from '../progress/celebration';
import { computeProgress } from '../progress/progressEngine';
import { TOTAL_KM } from '../data/mileposts';

describe('shouldCelebrate', () => {
  it('is false before the journey is complete', () => {
    expect(shouldCelebrate(computeProgress(0), false)).toBe(false);
    expect(shouldCelebrate(computeProgress(TOTAL_KM / 2), false)).toBe(false);
  });

  it('is true at completion until dismissed', () => {
    expect(shouldCelebrate(computeProgress(TOTAL_KM), false)).toBe(true);
    expect(shouldCelebrate(computeProgress(TOTAL_KM), true)).toBe(false);
  });
});
