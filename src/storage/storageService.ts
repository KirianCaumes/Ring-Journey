/**
 * Persists the whole JourneyState as one JSON blob in AsyncStorage. Reads are
 * defensive: corrupt or missing data falls back to a fresh state.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from './keys';
import { JourneyState, SCHEMA_VERSION, ThemeMode, CharacterId } from './types';
import { emptyState, normalizeSessions } from './sessions';

export interface StorageService {
  load(): Promise<JourneyState>;
  save(state: JourneyState): Promise<void>;
}

export function createStorageService(): StorageService {
  return {
    async load(): Promise<JourneyState> {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEYS.journeyState);
        if (!raw) return emptyState();
        return migrate(JSON.parse(raw));
      } catch {
        return emptyState();
      }
    },
    async save(state: JourneyState): Promise<void> {
      await AsyncStorage.setItem(STORAGE_KEYS.journeyState, JSON.stringify(state));
    },
  };
}

const THEME_MODES: ThemeMode[] = ['system', 'light', 'dark'];
const CHARACTERS: CharacterId[] = [
  'frodo',
  'sam',
  'merry',
  'pippin',
  'gandalf',
  'aragorn',
  'boromir',
  'legolas',
  'gimli',
  'gollum',
];

/** Repair shape from older/partial data and re-normalize sessions. */
export function migrate(state: unknown): JourneyState {
  const s = (state ?? {}) as Partial<JourneyState>;
  const themeMode = THEME_MODES.includes(s.settings?.themeMode as ThemeMode)
    ? (s.settings!.themeMode as ThemeMode)
    : 'system';
  const character = CHARACTERS.includes(s.settings?.character as CharacterId)
    ? (s.settings!.character as CharacterId)
    : 'frodo';
  const watermark = s.settings?.milestoneWatermarkKm;
  return {
    schemaVersion: SCHEMA_VERSION,
    settings: {
      backgroundSyncEnabled: !!s.settings?.backgroundSyncEnabled,
      unit: s.settings?.unit === 'mi' ? 'mi' : 'km',
      themeMode,
      character,
      // Default new installs to on; preserve an explicit false from older data.
      milestoneNotificationsEnabled: s.settings?.milestoneNotificationsEnabled !== false,
      ...(typeof watermark === 'number' && Number.isFinite(watermark)
        ? { milestoneWatermarkKm: watermark }
        : {}),
    },
    sessions: normalizeSessions(Array.isArray(s.sessions) ? s.sessions : []),
  };
}
