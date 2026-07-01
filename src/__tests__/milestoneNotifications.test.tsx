import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import {
  useMilestoneNotifications,
  MilestoneNotificationsParams,
} from '../hooks/useMilestoneNotifications';
import { MockNotificationService } from '../services/notifications/MockNotificationService';
import { landmarksBetween } from '../progress/milestones';
import { MILEPOSTS } from '../data/mileposts';

// A landmark strictly inside the route, used to drive a real crossing.
const L = MILEPOSTS.filter(m => m.landmark && m.absKm > 1)[0];

/** Renders the hook (no UI) so its effects run under `act`. */
function Harness(props: MilestoneNotificationsParams) {
  useMilestoneNotifications(props);
  return null;
}

async function renderHook(props: MilestoneNotificationsParams) {
  let tree: TestRenderer.ReactTestRenderer;
  await act(async () => {
    tree = TestRenderer.create(<Harness {...props} />);
  });
  // Flush the fire-and-forget notification microtask chain.
  await act(async () => {
    await Promise.resolve();
  });
  return tree!;
}

const base = (
  over: Partial<MilestoneNotificationsParams>,
  notifier: MockNotificationService,
  setWatermark: jest.Mock,
): MilestoneNotificationsParams => ({
  walkedKm: 0,
  hasRead: true,
  notificationsEnabled: true,
  watermarkKm: undefined,
  unit: 'km',
  notifications: notifier,
  setWatermark,
  ...over,
});

describe('useMilestoneNotifications', () => {
  it('does nothing until a genuine reading has happened (hasRead=false)', async () => {
    const notifier = new MockNotificationService(true);
    const setWatermark = jest.fn();
    await renderHook(base({ hasRead: false, walkedKm: L.absKm + 5 }, notifier, setWatermark));
    expect(setWatermark).not.toHaveBeenCalled();
    expect(notifier.sent).toHaveLength(0);
  });

  it('seeds the watermark silently on the first read (no notifications)', async () => {
    const notifier = new MockNotificationService(true);
    const setWatermark = jest.fn();
    await renderHook(
      base({ watermarkKm: undefined, walkedKm: L.absKm + 5 }, notifier, setWatermark),
    );
    expect(setWatermark).toHaveBeenCalledWith(L.absKm + 5);
    expect(notifier.sent).toHaveLength(0); // already-passed landmarks are NOT replayed
  });

  it('fires a notification for each landmark crossed, exactly once, and advances the watermark', async () => {
    const notifier = new MockNotificationService(true);
    const setWatermark = jest.fn();
    const from = L.absKm - 0.05;
    const to = L.absKm;
    const expected = landmarksBetween(from, to).map(m => m.id);
    expect(expected).toContain(L.id); // sanity: this really is a crossing

    await renderHook(base({ watermarkKm: from, walkedKm: to }, notifier, setWatermark));

    expect(notifier.sent.map(s => s.milepost.id)).toEqual(expected);
    expect(setWatermark).toHaveBeenCalledWith(to); // handled up to here → no replays
  });

  it('advances the watermark but sends nothing when notifications are disabled', async () => {
    const notifier = new MockNotificationService(true);
    const setWatermark = jest.fn();
    await renderHook(
      base(
        { notificationsEnabled: false, watermarkKm: L.absKm - 0.05, walkedKm: L.absKm },
        notifier,
        setWatermark,
      ),
    );
    expect(notifier.sent).toHaveLength(0);
    expect(setWatermark).toHaveBeenCalledWith(L.absKm); // still advanced, so re-enabling won't replay
  });

  it('does nothing when distance has not advanced past the watermark', async () => {
    const notifier = new MockNotificationService(true);
    const setWatermark = jest.fn();
    await renderHook(
      base({ watermarkKm: L.absKm, walkedKm: L.absKm }, notifier, setWatermark),
    );
    expect(setWatermark).not.toHaveBeenCalled();
    expect(notifier.sent).toHaveLength(0);
  });

  it('does not send when permission is absent, but still advances the watermark', async () => {
    const notifier = new MockNotificationService(false); // permission denied
    const setWatermark = jest.fn();
    await renderHook(
      base({ watermarkKm: L.absKm - 0.05, walkedKm: L.absKm }, notifier, setWatermark),
    );
    expect(notifier.sent).toHaveLength(0);
    expect(setWatermark).toHaveBeenCalledWith(L.absKm);
  });
});
