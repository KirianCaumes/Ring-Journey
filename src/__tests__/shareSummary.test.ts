import { buildShareSummary } from '../components/share/shareSummary';
import { computeProgress } from '../progress/progressEngine';
import { TOTAL_KM } from '../data/mileposts';

const DATE = '2026-07-01T10:00:00.000Z';

describe('buildShareSummary', () => {
  it('summarises the start of the journey', () => {
    const s = buildShareSummary(computeProgress(0), 'km', DATE);
    expect(s.title).toBe('Ring Journey');
    expect(s.distanceLabel).toBe('0 km');
    expect(s.pctLabel).toBe('0%');
    expect(s.stageName).toContain('Bag End');
    expect(s.dateLabel).toBeTruthy();
  });

  it('summarises completion', () => {
    const s = buildShareSummary(computeProgress(TOTAL_KM), 'km', DATE);
    expect(s.pctLabel).toBe('100%');
    expect(s.nearLabel).toBe('The Ring is destroyed');
    expect(s.totalLabel).toBe(s.distanceLabel);
  });

  it('respects the display unit', () => {
    const s = buildShareSummary(computeProgress(TOTAL_KM), 'mi', DATE);
    expect(s.distanceLabel).toContain('mi');
    expect(s.totalLabel).toContain('mi');
  });
});
