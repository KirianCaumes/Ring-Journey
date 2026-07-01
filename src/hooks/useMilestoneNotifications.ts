/**
 * Fires a local notification when the played walked distance crosses a named
 * landmark. Driven off the engine's `walkedKm` (sum of played intervals only), so
 * distance accrued while paused never triggers a notification.
 *
 * A persisted watermark records the distance already checked. It is seeded
 * silently from the first real read (so upgrading users with existing progress
 * aren't spammed for landmarks they long passed), then advances past each crossed
 * landmark exactly once — even when notifications are off or unpermitted, so
 * re-enabling later doesn't replay old milestones.
 */
import { useEffect, useRef } from 'react';
import { landmarksBetween } from '../progress/milestones';
import { INotificationService } from '../services/notifications/INotificationService';
import { DistanceUnit } from '../storage/types';

export interface MilestoneNotificationsParams {
  walkedKm: number;
  hasRead: boolean;
  notificationsEnabled: boolean;
  watermarkKm: number | undefined;
  unit: DistanceUnit;
  notifications: INotificationService;
  setWatermark: (km: number) => void;
}

export function useMilestoneNotifications({
  walkedKm,
  hasRead,
  notificationsEnabled,
  watermarkKm,
  unit,
  notifications,
  setWatermark,
}: MilestoneNotificationsParams): void {
  // Guard against the watermark write racing its own re-render.
  const seeding = useRef(false);

  useEffect(() => {
    // Wait for a genuine distance reading before touching the watermark.
    if (!hasRead) return;

    // First run ever: seed the baseline to the current distance, no notifications.
    if (watermarkKm === undefined) {
      if (seeding.current) return;
      seeding.current = true;
      setWatermark(walkedKm);
      return;
    }
    seeding.current = false;

    if (walkedKm <= watermarkKm) return;

    const crossed = landmarksBetween(watermarkKm, walkedKm);
    if (crossed.length === 0) return; // advanced, but past no landmark — leave watermark

    // Record that everything up to here is handled (prevents replays / retroactive spam).
    setWatermark(walkedKm);
    if (!notificationsEnabled) return;

    (async () => {
      if (!(await notifications.hasPermission())) return;
      for (const m of crossed) {
        await notifications.notifyMilestone(m, unit);
      }
    })();
  }, [
    hasRead,
    walkedKm,
    watermarkKm,
    notificationsEnabled,
    unit,
    notifications,
    setWatermark,
  ]);
}
