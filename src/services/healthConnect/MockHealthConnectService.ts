/**
 * Deterministic in-memory Health Connect for tests and emulator dev (where no
 * step sensor exists). By default it pretends the walker covers `kmPerHour`
 * kilometres for every active hour, so progress is predictable.
 */
import {
  HCAvailability,
  HCPermissionResult,
  IHealthConnectService,
  HCError,
} from './IHealthConnectService';

export interface MockOptions {
  kmPerHour?: number;
  availability?: HCAvailability;
  granted?: boolean;
  throwOnRead?: boolean;
  /** Override the per-interval distance entirely. */
  distanceFn?: (start: Date, end: Date) => number;
}

const HOUR_MS = 3600_000;

export class MockHealthConnectService implements IHealthConnectService {
  private opts: Required<Omit<MockOptions, 'distanceFn'>> & Pick<MockOptions, 'distanceFn'>;
  public readCalls: { start: Date; end: Date }[] = [];

  constructor(options: MockOptions = {}) {
    this.opts = {
      kmPerHour: options.kmPerHour ?? 1,
      availability: options.availability ?? 'available',
      granted: options.granted ?? true,
      throwOnRead: options.throwOnRead ?? false,
      distanceFn: options.distanceFn,
    };
  }

  async init(): Promise<HCAvailability> {
    return this.opts.availability;
  }

  async getAvailability(): Promise<HCAvailability> {
    return this.opts.availability;
  }

  async requestPermissions(): Promise<HCPermissionResult> {
    return this.opts.granted ? 'granted' : 'denied';
  }

  async hasPermissions(): Promise<boolean> {
    return this.opts.granted;
  }

  async readDistanceKm(start: Date, end: Date): Promise<number> {
    this.readCalls.push({ start, end });
    if (this.opts.throwOnRead) {
      throw new HCError('read_failed', 'mock failure');
    }
    if (this.opts.distanceFn) return this.opts.distanceFn(start, end);
    const hours = Math.max(0, (end.getTime() - start.getTime()) / HOUR_MS);
    return hours * this.opts.kmPerHour;
  }

  openSettings(): void {
    /* no-op */
  }
}
