/**
 * Mockable seam over Health Connect. Everything that touches the native
 * react-native-health-connect module lives behind this interface so the rest
 * of the app (and the tests) can stay platform-agnostic.
 */
export type HCAvailability =
  | 'available' // provider present, ready to use
  | 'not_installed' // needs the Health Connect app / a provider update (Android 13-)
  | 'unsupported'; // device can't run Health Connect

export type HCPermissionResult = 'granted' | 'denied';

export type HCErrorCode = 'permission_denied' | 'unavailable' | 'read_failed';

export class HCError extends Error {
  code: HCErrorCode;
  constructor(code: HCErrorCode, message?: string) {
    super(message ?? code);
    this.name = 'HCError';
    this.code = code;
  }
}

export interface IHealthConnectService {
  /** Initialise the SDK and report availability. */
  init(): Promise<HCAvailability>;
  getAvailability(): Promise<HCAvailability>;
  /** Request READ Distance (and optionally background read). */
  requestPermissions(includeBackground?: boolean): Promise<HCPermissionResult>;
  hasPermissions(): Promise<boolean>;
  /** Total distance (km) recorded in [start, end]. Throws HCError on failure. */
  readDistanceKm(start: Date, end: Date): Promise<number>;
  /** Open the system Health Connect settings (for granting/installing). */
  openSettings(): void;
}
