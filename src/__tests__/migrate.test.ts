// storageService imports AsyncStorage at module load; migrate() itself never
// touches it, so a minimal default-export mock is enough to load the module.
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(() => Promise.resolve(null)),
    setItem: jest.fn(() => Promise.resolve()),
    removeItem: jest.fn(() => Promise.resolve()),
  },
}));

import { migrate } from '../storage/storageService';
import { SCHEMA_VERSION } from '../storage/types';

describe('migrate (storage / backup-import validation gate)', () => {
  it('returns a fully-formed default state from null/undefined/garbage', () => {
    for (const bad of [null, undefined, 42, 'nope', []]) {
      const s = migrate(bad as unknown);
      expect(s.schemaVersion).toBe(SCHEMA_VERSION);
      expect(s.sessions).toEqual([]);
      expect(s.settings.themeMode).toBe('system');
      expect(s.settings.character).toBe('frodo');
      expect(s.settings.unit).toBe('km');
      expect(s.settings.backgroundSyncEnabled).toBe(false);
      expect(s.settings.milestoneNotificationsEnabled).toBe(true);
      expect(s.settings.milestoneWatermarkKm).toBeUndefined();
    }
  });

  it('preserves valid settings and coerces invalid enums to defaults', () => {
    const valid = migrate({
      settings: { themeMode: 'dark', character: 'gandalf', unit: 'mi', backgroundSyncEnabled: true },
    });
    expect(valid.settings.themeMode).toBe('dark');
    expect(valid.settings.character).toBe('gandalf');
    expect(valid.settings.unit).toBe('mi');
    expect(valid.settings.backgroundSyncEnabled).toBe(true);

    const invalid = migrate({ settings: { themeMode: 'neon', character: 'sauron', unit: 'lightyears' } });
    expect(invalid.settings.themeMode).toBe('system');
    expect(invalid.settings.character).toBe('frodo');
    expect(invalid.settings.unit).toBe('km');
  });

  it('defaults milestone notifications on, but preserves an explicit false', () => {
    expect(migrate({ settings: {} }).settings.milestoneNotificationsEnabled).toBe(true);
    expect(
      migrate({ settings: { milestoneNotificationsEnabled: false } }).settings
        .milestoneNotificationsEnabled,
    ).toBe(false);
  });

  it('keeps a finite watermark but drops NaN/Infinity/non-numbers', () => {
    expect(migrate({ settings: { milestoneWatermarkKm: 123.4 } }).settings.milestoneWatermarkKm).toBe(123.4);
    for (const bad of [NaN, Infinity, -Infinity, '50', null]) {
      expect(
        migrate({ settings: { milestoneWatermarkKm: bad } as never }).settings.milestoneWatermarkKm,
      ).toBeUndefined();
    }
  });

  it('re-normalizes sessions: drops non-arrays, sorts, and enforces ≤1 open', () => {
    expect(migrate({ sessions: 'not-an-array' }).sessions).toEqual([]);

    const s = migrate({
      sessions: [
        { id: 'b', start: '2026-06-30T10:00:00.000Z', end: null },
        { id: 'a', start: '2026-06-30T08:00:00.000Z', end: null },
      ],
    });
    expect(s.sessions.map(x => x.id)).toEqual(['a', 'b']); // sorted by start
    expect(s.sessions.filter(x => x.end === null)).toHaveLength(1); // only the last stays open
    expect(s.sessions[0].end).toBe('2026-06-30T10:00:00.000Z'); // earlier open closed at next start
  });

  it('always stamps the current schema version', () => {
    expect(migrate({ schemaVersion: 999 }).schemaVersion).toBe(SCHEMA_VERSION);
  });
});
