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

import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { useJourneyProgress, JourneyProgressHook } from '../hooks/useJourneyProgress';
import { MockHealthConnectService } from '../services/healthConnect/MockHealthConnectService';
import { HCError } from '../services/healthConnect/IHealthConnectService';
import { JourneySession } from '../storage/types';

const CLOSED: JourneySession[] = [
  { id: 'a', start: '2026-06-30T09:00:00.000Z', end: '2026-06-30T10:00:00.000Z' },
];

const flush = async () => {
  await Promise.resolve();
  await Promise.resolve();
};

function render(hc: MockHealthConnectService, sessions: JourneySession[], enabled: boolean) {
  const holder = { current: null as unknown as JourneyProgressHook };
  function Harness() {
    holder.current = useJourneyProgress(sessions, hc, enabled, false);
    return null;
  }
  act(() => {
    TestRenderer.create(<Harness />);
  });
  return holder;
}

describe('useJourneyProgress lastUpdatedAt', () => {
  beforeEach(() => mockStore.clear());

  it('records a lastUpdatedAt timestamp after a successful read', async () => {
    const hc = new MockHealthConnectService({ kmPerHour: 1 });
    const holder = render(hc, CLOSED, true);
    await act(async () => {
      await flush();
    });
    expect(holder.current.hasRead).toBe(true);
    expect(typeof holder.current.lastUpdatedAt).toBe('number');
  });

  it('leaves lastUpdatedAt null when the read fails', async () => {
    const hc = new MockHealthConnectService({ throwOnRead: true });
    const holder = render(hc, CLOSED, true);
    await act(async () => {
      await flush();
    });
    expect(holder.current.error).toBeTruthy();
    expect(holder.current.lastUpdatedAt).toBeNull();
  });

  it('keeps the last good lastUpdatedAt when a later read fails', async () => {
    const hc = new MockHealthConnectService({ kmPerHour: 1 });
    const holder = render(hc, CLOSED, true);
    await act(async () => {
      await flush();
    });
    const firstStamp = holder.current.lastUpdatedAt;
    expect(typeof firstStamp).toBe('number');

    hc.readDistanceKm = async () => {
      throw new HCError('read_failed', 'later failure');
    };
    await act(async () => {
      await holder.current.refresh();
      await flush();
    });
    expect(holder.current.error).toBeTruthy();
    expect(holder.current.lastUpdatedAt).toBe(firstStamp);
  });
});
