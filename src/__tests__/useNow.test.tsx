import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { useNow } from '../hooks/useNow';

function renderNow(intervalMs?: number) {
  const values: number[] = [];
  function Harness() {
    values.push(useNow(intervalMs));
    return null;
  }
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => {
    tree = TestRenderer.create(<Harness />);
  });
  return { values, tree };
}

describe('useNow', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('returns the current time on first render', () => {
    jest.setSystemTime(new Date(1_000_000_000_000));
    const { values } = renderNow(1000);
    expect(values[0]).toBe(1_000_000_000_000);
  });

  it('re-renders with the new time on each interval tick', () => {
    jest.setSystemTime(new Date(1_000_000_000_000));
    const { values } = renderNow(1000);
    // advanceTimersByTime moves the mocked clock AND fires the interval, so the
    // callback reads Date.now() === base + advanced.
    act(() => jest.advanceTimersByTime(5000));
    expect(values[values.length - 1]).toBe(1_000_000_005_000);
  });

  it('clears its interval on unmount', () => {
    const { tree } = renderNow(1000);
    const clearSpy = jest.spyOn(globalThis, 'clearInterval');
    act(() => tree.unmount());
    expect(clearSpy).toHaveBeenCalled();
    clearSpy.mockRestore();
  });
});
