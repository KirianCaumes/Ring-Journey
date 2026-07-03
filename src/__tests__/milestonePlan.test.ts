import { planMilestones } from '../progress/milestones';
import { MILEPOSTS } from '../data/mileposts';

const LANDMARKS = MILEPOSTS.filter(m => m.landmark).sort((a, b) => a.absKm - b.absKm);
const firstLandmark = LANDMARKS[0];

describe('planMilestones', () => {
  it('seeds a missing watermark and notifies nothing', () => {
    const p = planMilestones(12.3, undefined);
    expect(p.seeded).toBe(true);
    expect(p.watermark).toBe(12.3);
    expect(p.crossed).toEqual([]);
  });

  it('does not advance the watermark or notify when no landmark is crossed', () => {
    const justBefore = firstLandmark.absKm - 0.01;
    const p = planMilestones(justBefore, firstLandmark.absKm - 0.02);
    expect(p.seeded).toBe(false);
    expect(p.crossed).toEqual([]);
    expect(p.watermark).toBe(firstLandmark.absKm - 0.02); // unchanged
  });

  it('advances to walkedKm and reports the landmark when crossed', () => {
    const from = firstLandmark.absKm - 0.01;
    const to = firstLandmark.absKm + 0.01;
    const p = planMilestones(to, from);
    expect(p.crossed.map(m => m.id)).toContain(firstLandmark.id);
    expect(p.watermark).toBe(to);
  });

  it('never rewinds the watermark on a lower reading', () => {
    const p = planMilestones(5, 20);
    expect(p.crossed).toEqual([]);
    expect(p.watermark).toBe(20);
  });
});
