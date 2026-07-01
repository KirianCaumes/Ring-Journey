/**
 * Bridges the session list to Health Connect: sums the Distance aggregate over
 * each ACTIVE interval. Paused gaps are never queried, so they never count.
 * The open session's end defaults to `now`, so progress advances while playing.
 */
import { IHealthConnectService } from '../healthConnect/IHealthConnectService';
import { activeIntervals } from '../../storage/sessions';
import { JourneySession } from '../../storage/types';

export async function computeJourneyDistanceKm(
  sessions: JourneySession[],
  hc: IHealthConnectService,
  now: Date = new Date(),
): Promise<number> {
  const intervals = activeIntervals(sessions, now.toISOString());
  const parts = await Promise.all(
    intervals.map(({ start, end }) => {
      const s = new Date(start);
      const e = new Date(end);
      return s < e ? hc.readDistanceKm(s, e) : Promise.resolve(0);
    }),
  );
  return parts.reduce((sum, km) => sum + km, 0);
}
