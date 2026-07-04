import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { usePullToRefresh } from '../hooks/usePullToRefresh';

function setup(run: () => Promise<unknown>, minVisibleMs?: number) {
  const holder: { refreshing: boolean; onRefresh: () => void } = {
    refreshing: false,
    onRefresh: () => {},
  };
  function Harness() {
    const api = usePullToRefresh(run, minVisibleMs);
    holder.refreshing = api.refreshing;
    holder.onRefresh = api.onRefresh;
    return null;
  }
  act(() => {
    TestRenderer.create(<Harness />);
  });
  return holder;
}

const flush = async () => {
  await Promise.resolve();
  await Promise.resolve();
};

describe('usePullToRefresh', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('starts not refreshing', () => {
    const h = setup(() => Promise.resolve(), 400);
    expect(h.refreshing).toBe(false);
  });

  it('sets refreshing true on pull and runs the action once', async () => {
    const run = jest.fn(() => Promise.resolve());
    const h = setup(run, 400);
    await act(async () => {
      h.onRefresh();
    });
    expect(run).toHaveBeenCalledTimes(1);
    expect(h.refreshing).toBe(true);
  });

  it('holds the spinner for at least minVisibleMs when the read is instant', async () => {
    const run = jest.fn(() => Promise.resolve());
    const h = setup(run, 400);
    await act(async () => {
      h.onRefresh();
    });
    expect(h.refreshing).toBe(true); // read finished, floor not yet elapsed
    await act(async () => {
      jest.advanceTimersByTime(399);
      await flush();
    });
    expect(h.refreshing).toBe(true);
    await act(async () => {
      jest.advanceTimersByTime(1);
      await flush();
    });
    expect(h.refreshing).toBe(false);
  });

  it('clears refreshing even if the action rejects', async () => {
    const run = jest.fn(() => Promise.reject(new Error('boom')));
    const h = setup(run, 100);
    await act(async () => {
      h.onRefresh();
      await flush();
    });
    await act(async () => {
      jest.advanceTimersByTime(100);
      await flush();
    });
    expect(h.refreshing).toBe(false);
  });
});
