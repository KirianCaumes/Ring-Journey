/**
 * In-memory notification service for tests and emulator dev — records what would
 * have been posted instead of touching the native module.
 */
import { INotificationService } from './INotificationService';
import { Milepost } from '../../data/mileposts';
import { DistanceUnit } from '../../storage/types';

export class MockNotificationService implements INotificationService {
  granted: boolean;
  readonly sent: { milepost: Milepost; unit: DistanceUnit }[] = [];

  constructor(granted = true) {
    this.granted = granted;
  }

  async requestPermission(): Promise<boolean> {
    return this.granted;
  }

  async hasPermission(): Promise<boolean> {
    return this.granted;
  }

  async notifyMilestone(milepost: Milepost, unit: DistanceUnit): Promise<void> {
    this.sent.push({ milepost, unit });
  }
}
