/**
 * One background sync pass, reusable from the headless task and the foreground
 * fetch callback. Pure orchestration over injected services so it unit-tests
 * without native modules (the caller supplies the real implementations).
 *
 * Reads distance from Health Connect, updates the last-distance cache, and fires
 * milestone notifications for any landmarks crossed since the persisted watermark
 * — exactly once, matching the foreground `useMilestoneNotifications` behaviour.
 * A no-op unless background sync is enabled, the journey is playing, and access
 * is granted.
 */
import type { StorageService } from '../../storage/storageService';
import { IHealthConnectService } from '../healthConnect/IHealthConnectService';
import { INotificationService } from '../notifications/INotificationService';
import { computeJourneyDistanceKm } from '../distance/computeJourneyDistance';
import { isPlaying, setMilestoneWatermark } from '../../storage/sessions';
import { planMilestones } from '../../progress/milestones';
import { saveCachedKm } from '../../storage/distanceCache';

export interface BackgroundSyncDeps {
  storage: StorageService;
  hc: IHealthConnectService;
  notifications: INotificationService;
}

/** Result is for tests/telemetry; callers can ignore it. */
export interface BackgroundSyncResult {
  ran: boolean; // true if a distance read actually happened
  walkedKm?: number;
  notified: number; // landmarks announced this pass
}

export async function runBackgroundSync({
  storage,
  hc,
  notifications,
}: BackgroundSyncDeps): Promise<BackgroundSyncResult> {
  const state = await storage.load();
  if (!state.settings.backgroundSyncEnabled || !isPlaying(state)) {
    return { ran: false, notified: 0 };
  }

  if ((await hc.init()) !== 'available' || !(await hc.hasPermissions())) {
    return { ran: false, notified: 0 };
  }

  const walkedKm = await computeJourneyDistanceKm(state.sessions, hc);
  await saveCachedKm(walkedKm);

  const plan = planMilestones(walkedKm, state.settings.milestoneWatermarkKm);
  if (plan.watermark !== state.settings.milestoneWatermarkKm) {
    await storage.save(setMilestoneWatermark(state, plan.watermark));
  }

  if (
    plan.crossed.length === 0 ||
    !state.settings.milestoneNotificationsEnabled ||
    !(await notifications.hasPermission())
  ) {
    return { ran: true, walkedKm, notified: 0 };
  }

  for (const m of plan.crossed) {
    await notifications.notifyMilestone(m, state.settings.unit);
  }
  return { ran: true, walkedKm, notified: plan.crossed.length };
}
