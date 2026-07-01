/** Shared persistence types (local-only; no accounts). */

export type DistanceUnit = 'km' | 'mi';

export type ThemeMode = 'system' | 'light' | 'dark';

export type CharacterId =
  | 'frodo'
  | 'sam'
  | 'merry'
  | 'pippin'
  | 'gandalf'
  | 'aragorn'
  | 'boromir'
  | 'legolas'
  | 'gimli'
  | 'gollum';

/**
 * An active interval of the journey. `end === null` means it is currently
 * playing (open). Progress distance is summed only over these intervals, so
 * paused gaps never count.
 */
export interface JourneySession {
  id: string;
  start: string; // UTC ISO 8601
  end: string | null; // UTC ISO 8601, or null while playing
}

export interface Settings {
  backgroundSyncEnabled: boolean;
  unit: DistanceUnit; // display only; the engine always works in km
  themeMode: ThemeMode; // system-follow by default
  character: CharacterId; // avatar shown on the timeline
  milestoneNotificationsEnabled: boolean; // notify when a landmark is crossed
  /**
   * Highest played distance (km) already checked for milestone crossings.
   * `undefined` means "not yet initialised" — the first read seeds it to the
   * current distance silently so already-passed landmarks don't all fire at once.
   */
  milestoneWatermarkKm?: number;
}

export interface JourneyState {
  sessions: JourneySession[]; // ordered by start; at most one open
  settings: Settings;
  schemaVersion: number;
}

export const SCHEMA_VERSION = 1;
