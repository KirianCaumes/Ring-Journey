import { computeJourneyDistanceKm } from '../services/distance/computeJourneyDistance';
import { MockHealthConnectService } from '../services/healthConnect/MockHealthConnectService';
import { JourneySession } from '../storage/types';

const T = (h: number) => `2026-06-30T${String(h).padStart(2, '0')}:00:00.000Z`;
const D = (h: number) => new Date(T(h));

describe('computeJourneyDistanceKm', () => {
  it('uses `now` as the end of an open session', async () => {
    const hc = new MockHealthConnectService({ kmPerHour: 1 });
    const sessions: JourneySession[] = [{ id: 'a', start: T(9), end: null }];
    const km = await computeJourneyDistanceKm(sessions, hc, D(11));
    expect(km).toBe(2); // 2 active hours @ 1 km/h
    expect(hc.readCalls).toHaveLength(1);
    expect(hc.readCalls[0].end).toEqual(D(11));
  });

  it('sums only active intervals and skips the paused gap', async () => {
    const hc = new MockHealthConnectService({ kmPerHour: 1 });
    const sessions: JourneySession[] = [
      { id: 'a', start: T(8), end: T(9) }, // 1h active
      { id: 'b', start: T(10), end: null }, // 2h active (gap 9-10 paused)
    ];
    const km = await computeJourneyDistanceKm(sessions, hc, D(12));
    expect(km).toBe(3); // 1 + 2, the 9→10 gap excluded
  });

  it('contributes 0 for an inverted/future interval', async () => {
    const hc = new MockHealthConnectService({ kmPerHour: 5 });
    const sessions: JourneySession[] = [{ id: 'a', start: T(14), end: T(10) }];
    const km = await computeJourneyDistanceKm(sessions, hc, D(20));
    expect(km).toBe(0);
    expect(hc.readCalls).toHaveLength(0); // never queried
  });

  it('returns 0 for an empty session list', async () => {
    const hc = new MockHealthConnectService();
    expect(await computeJourneyDistanceKm([], hc, D(12))).toBe(0);
  });

  it('propagates a Health Connect read failure', async () => {
    const hc = new MockHealthConnectService({ throwOnRead: true });
    const sessions: JourneySession[] = [{ id: 'a', start: T(9), end: null }];
    await expect(computeJourneyDistanceKm(sessions, hc, D(11))).rejects.toThrow();
  });
});
