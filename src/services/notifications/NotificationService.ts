/**
 * Real local-notification implementation wrapping @notifee/react-native.
 * Posts a milestone notification on a dedicated Android channel.
 */
import notifee, {
  AndroidImportance,
  AuthorizationStatus,
} from '@notifee/react-native';
import { INotificationService } from './INotificationService';
import { Milepost } from '../../data/mileposts';
import { DistanceUnit } from '../../storage/types';
import { formatDistance, shortName } from '../../utils/format';

const CHANNEL_ID = 'milestones';

const isAllowed = (status: number): boolean =>
  status === AuthorizationStatus.AUTHORIZED ||
  status === AuthorizationStatus.PROVISIONAL;

export class NotificationService implements INotificationService {
  private channelReady = false;

  async requestPermission(): Promise<boolean> {
    const settings = await notifee.requestPermission();
    return isAllowed(settings.authorizationStatus);
  }

  async hasPermission(): Promise<boolean> {
    const settings = await notifee.getNotificationSettings();
    return isAllowed(settings.authorizationStatus);
  }

  async notifyMilestone(milepost: Milepost, unit: DistanceUnit): Promise<void> {
    await this.ensureChannel();
    await notifee.displayNotification({
      title: `You've reached ${shortName(milepost)}`,
      body: `${milepost.description} — ${formatDistance(milepost.absKm, unit)}`,
      android: {
        channelId: CHANNEL_ID,
        // Monochrome status-bar icon; falls back to the launcher icon if absent.
        smallIcon: 'ic_stat_ring',
        pressAction: { id: 'default' },
      },
    });
  }

  private async ensureChannel(): Promise<void> {
    if (this.channelReady) return;
    await notifee.createChannel({
      id: CHANNEL_ID,
      name: 'Journey milestones',
      description: 'Alerts when you reach a landmark on the road to Mount Doom',
      importance: AndroidImportance.DEFAULT,
    });
    this.channelReady = true;
  }
}
