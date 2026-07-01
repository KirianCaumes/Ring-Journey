/**
 * Mockable seam over local notifications. Everything that touches the native
 * notifee module lives behind this interface so the rest of the app (and the
 * tests) stay platform-agnostic — same pattern as IHealthConnectService.
 */
import { Milepost } from '../../data/mileposts';
import { DistanceUnit } from '../../storage/types';

export interface INotificationService {
  /** Ask the OS for permission to post notifications (Android 13+). */
  requestPermission(): Promise<boolean>;
  /** Whether notifications are currently permitted. */
  hasPermission(): Promise<boolean>;
  /** Post a "you've reached <landmark>" notification. */
  notifyMilestone(milepost: Milepost, unit: DistanceUnit): Promise<void>;
}
