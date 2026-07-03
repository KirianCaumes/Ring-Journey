// In-memory AsyncStorage (the `mock` prefix lets the jest factory reference it).
const mockStore = new Map<string, string>();
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn((k: string) => Promise.resolve(mockStore.has(k) ? mockStore.get(k)! : null)),
    setItem: jest.fn((k: string, v: string) => {
      mockStore.set(k, v);
      return Promise.resolve();
    }),
    removeItem: jest.fn((k: string) => {
      mockStore.delete(k);
      return Promise.resolve();
    }),
  },
}));

import { loadCachedKm, saveCachedKm } from '../storage/distanceCache';
import { STORAGE_KEYS } from '../storage/keys';

beforeEach(() => mockStore.clear());

describe('distanceCache', () => {
  it('returns null when nothing is cached', async () => {
    expect(await loadCachedKm()).toBeNull();
  });

  it('round-trips a saved distance', async () => {
    await saveCachedKm(5.47);
    expect(await loadCachedKm()).toBeCloseTo(5.47, 5);
  });

  it('ignores invalid values on save', async () => {
    await saveCachedKm(NaN);
    await saveCachedKm(-3);
    await saveCachedKm(Infinity);
    expect(await loadCachedKm()).toBeNull();
  });

  it('returns null for corrupt stored data', async () => {
    mockStore.set(STORAGE_KEYS.cachedKm, 'not-a-number');
    expect(await loadCachedKm()).toBeNull();
  });
});
