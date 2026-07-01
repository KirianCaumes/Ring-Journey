/**
 * Real Health Connect implementation wrapping react-native-health-connect.
 * Reads the Distance aggregate (meters → km) over a time range.
 */
import {
  initialize,
  getSdkStatus,
  requestPermission,
  getGrantedPermissions,
  aggregateRecord,
  openHealthConnectSettings,
  SdkAvailabilityStatus,
} from 'react-native-health-connect';
import {
  HCAvailability,
  HCError,
  HCPermissionResult,
  IHealthConnectService,
} from './IHealthConnectService';

const DISTANCE_READ = { accessType: 'read', recordType: 'Distance' } as const;
const BACKGROUND_READ = {
  accessType: 'read',
  recordType: 'BackgroundAccessPermission',
} as const;

function mapStatus(status: number): HCAvailability {
  switch (status) {
    case SdkAvailabilityStatus.SDK_AVAILABLE:
      return 'available';
    case SdkAvailabilityStatus.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED:
      return 'not_installed';
    default:
      return 'unsupported';
  }
}

const hasDistanceRead = (perms: { accessType: string; recordType: string }[]): boolean =>
  perms.some(p => p.recordType === 'Distance' && p.accessType === 'read');

export class HealthConnectService implements IHealthConnectService {
  private initialized = false;

  async init(): Promise<HCAvailability> {
    const availability = mapStatus(await getSdkStatus());
    if (availability === 'available') {
      this.initialized = await initialize();
      if (!this.initialized) return 'unsupported';
    }
    return availability;
  }

  async getAvailability(): Promise<HCAvailability> {
    return mapStatus(await getSdkStatus());
  }

  async requestPermissions(includeBackground = false): Promise<HCPermissionResult> {
    await this.ensureInit();
    const requested = includeBackground
      ? [DISTANCE_READ, BACKGROUND_READ]
      : [DISTANCE_READ];
    try {
      const granted = await requestPermission(requested);
      return hasDistanceRead(granted) ? 'granted' : 'denied';
    } catch (e) {
      throw new HCError('permission_denied', `requestPermission failed: ${String(e)}`);
    }
  }

  async hasPermissions(): Promise<boolean> {
    await this.ensureInit();
    return hasDistanceRead(await getGrantedPermissions());
  }

  async readDistanceKm(start: Date, end: Date): Promise<number> {
    await this.ensureInit();
    try {
      const res = await aggregateRecord({
        recordType: 'Distance',
        timeRangeFilter: {
          operator: 'between',
          startTime: start.toISOString(),
          endTime: end.toISOString(),
        },
      });
      return res?.DISTANCE?.inKilometers ?? 0;
    } catch (e) {
      throw new HCError('read_failed', String(e));
    }
  }

  openSettings(): void {
    openHealthConnectSettings();
  }

  private async ensureInit(): Promise<void> {
    if (this.initialized) return;
    const availability = await this.init();
    if (availability !== 'available') {
      throw new HCError('unavailable', `Health Connect ${availability}`);
    }
  }
}
