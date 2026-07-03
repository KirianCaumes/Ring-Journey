// distanceCache (imported transitively) touches AsyncStorage; give it an in-memory stub.
const mockStore = new Map<string, string>();
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn((k: string) => Promise.resolve(mockStore.has(k) ? mockStore.get(k)! : null)),
    setItem: jest.fn((k: string, v: string) => {
      mockStore.set(k, v);
      return Promise.resolve();
    }),
    removeItem: jest.fn(() => Promise.resolve()),
  },
}));

import { runBackgroundSync } from '../services/backgroundSync/runBackgroundSync';
import { loadCachedKm } from '../storage/distanceCache';
import { MockHealthConnectService } from '../services/healthConnect/MockHealthConnectService';
import { MockNotificationService } from '../services/notifications/MockNotificationService';
import type { StorageService } from '../storage/storageService';
import { emptyState } from '../storage/sessions';
import { JourneyState } from '../storage/types';
import { MILEPOSTS } from '../data/mileposts';

const firstLandmark = MILEPOSTS.filter(m => m.landmark).sort((a, b) => a.absKm - b.absKm)[0];

function makeStorage(initial: JourneyState) {
  let current = initial;
  const saved: JourneyState[] = [];
  const svc: StorageService = {
    load: async () => current,
    save: async s => {
      current = s;
      saved.push(s);
    },
  };
  return { svc, saved, get current() { return current; } };
}

/** An active (playing) journey with background sync + notifications on. */
function playingState(over: Partial<JourneyState['settings']> = {}): JourneyState {
  const base = emptyState();
  return {
    ...base,
    sessions: [{ id: 's', start: '2026-01-01T00:00:00.000Z', end: null }],
    settings: {
      ...base.settings,
      backgroundSyncEnabled: true,
      milestoneNotificationsEnabled: true,
      milestoneWatermarkKm: 0,
      ...over,
    },
  };
}

beforeEach(() => mockStore.clear());

describe('runBackgroundSync', () => {
  it('does nothing when background sync is disabled', async () => {
    const store = makeStorage(playingState({ backgroundSyncEnabled: false }));
    const notes = new MockNotificationService();
    const res = await runBackgroundSync({
      storage: store.svc,
      hc: new MockHealthConnectService({ distanceFn: () => 999 }),
      notifications: notes,
    });
    expect(res.ran).toBe(false);
    expect(notes.sent).toHaveLength(0);
  });

  it('does nothing when the journey is not playing', async () => {
    const paused = playingState();
    paused.sessions = [{ id: 's', start: '2026-01-01T00:00:00.000Z', end: '2026-01-01T01:00:00.000Z' }];
    const store = makeStorage(paused);
    const res = await runBackgroundSync({
      storage: store.svc,
      hc: new MockHealthConnectService({ distanceFn: () => 999 }),
      notifications: new MockNotificationService(),
    });
    expect(res.ran).toBe(false);
  });

  it('does nothing when Health Connect access is not granted', async () => {
    const store = makeStorage(playingState());
    const res = await runBackgroundSync({
      storage: store.svc,
      hc: new MockHealthConnectService({ granted: false, distanceFn: () => 999 }),
      notifications: new MockNotificationService(),
    });
    expect(res.ran).toBe(false);
  });

  it('fires a notification and advances the watermark when a landmark is crossed', async () => {
    const store = makeStorage(playingState({ milestoneWatermarkKm: firstLandmark.absKm - 0.01 }));
    const notes = new MockNotificationService();
    const target = firstLandmark.absKm + 0.01;
    const res = await runBackgroundSync({
      storage: store.svc,
      hc: new MockHealthConnectService({ distanceFn: () => target }),
      notifications: notes,
    });
    expect(res.ran).toBe(true);
    expect(res.notified).toBeGreaterThanOrEqual(1);
    expect(notes.sent.map(s => s.milepost.id)).toContain(firstLandmark.id);
    expect(store.current.settings.milestoneWatermarkKm).toBe(target);
  });

  it('does not notify when notifications are disabled, but still advances the watermark', async () => {
    const store = makeStorage(
      playingState({
        milestoneNotificationsEnabled: false,
        milestoneWatermarkKm: firstLandmark.absKm - 0.01,
      }),
    );
    const notes = new MockNotificationService();
    const target = firstLandmark.absKm + 0.01;
    const res = await runBackgroundSync({
      storage: store.svc,
      hc: new MockHealthConnectService({ distanceFn: () => target }),
      notifications: notes,
    });
    expect(res.notified).toBe(0);
    expect(notes.sent).toHaveLength(0);
    expect(store.current.settings.milestoneWatermarkKm).toBe(target);
  });

  it('caches the distance it reads', async () => {
    const store = makeStorage(playingState());
    await runBackgroundSync({
      storage: store.svc,
      hc: new MockHealthConnectService({ distanceFn: () => 3.14 }),
      notifications: new MockNotificationService(),
    });
    expect(await loadCachedKm()).toBeCloseTo(3.14, 5);
  });
});
