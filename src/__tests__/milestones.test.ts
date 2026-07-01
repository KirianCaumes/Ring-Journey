import { landmarksBetween } from '../progress/milestones';
import { Milepost } from '../data/mileposts';
import { computeJourneyDistanceKm } from '../services/distance/computeJourneyDistance';
import { MockHealthConnectService } from '../services/healthConnect/MockHealthConnectService';
import { JourneySession } from '../storage/types';

const T = (h: number) => `2026-06-30T${String(h).padStart(2, '0')}:00:00.000Z`;
const D = (h: number) => new Date(T(h));

const mp = (id: string, absKm: number, landmark: boolean): Milepost => ({
  id,
  stage: 1,
  dateLabel: '',
  description: id,
  legKm: 0,
  absKm,
  landmark,
});

const FIXTURE: Milepost[] = [
  mp('a', 10, true),
  mp('b', 20, false),
  mp('c', 30, true),
  mp('d', 40, true),
];

describe('landmarksBetween', () => {
  it('returns nothing when the distance did not advance', () => {
    expect(landmarksBetween(30, 30, FIXTURE)).toEqual([]);
    expect(landmarksBetween(30, 20, FIXTURE)).toEqual([]);
    expect(landmarksBetween(NaN, 30, FIXTURE)).toEqual([]);
  });

  it('is exclusive of prev and inclusive of new', () => {
    expect(landmarksBetween(9, 10, FIXTURE).map(m => m.id)).toEqual(['a']);
    expect(landmarksBetween(10, 10, FIXTURE)).toEqual([]);
    expect(landmarksBetween(10, 11, FIXTURE)).toEqual([]);
  });

  it('returns every landmark crossed in one jump, in order, skipping non-landmarks', () => {
    expect(landmarksBetween(5, 45, FIXTURE).map(m => m.id)).toEqual(['a', 'c', 'd']);
  });

  it('excludes distance accrued while paused (played intervals only)', async () => {
    // Played: 8→9 (1h) + 10→12 (2h) = 3 km. The paused gap 9→10 is NOT counted.
    const hc = new MockHealthConnectService({ kmPerHour: 1 });
    const sessions: JourneySession[] = [
      { id: 'a', start: T(8), end: T(9) },
      { id: 'b', start: T(10), end: null },
    ];
    const played = await computeJourneyDistanceKm(sessions, hc, D(12));
    expect(played).toBe(3);

    // A landmark at 3.5 km would only be "reached" if the paused hour counted (→4).
    const gated = [mp('gate', 3.5, true)];
    expect(landmarksBetween(0, played, gated)).toEqual([]);
  });
});
