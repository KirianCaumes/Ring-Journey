import { useCallback, useState } from 'react';

const delay = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

/**
 * Drives a pull-to-refresh control: exposes `refreshing` for the RefreshControl
 * and an `onRefresh` that runs `run` while holding the spinner up for at least
 * `minVisibleMs`. The floor matters because the Health Connect read is ~70ms —
 * without it the spinner would flash imperceptibly. Errors from `run` are
 * swallowed here (the underlying actions surface their own error state) so a
 * rejection can never wedge the spinner on.
 */
export function usePullToRefresh(
  run: () => Promise<unknown>,
  minVisibleMs = 400,
): { refreshing: boolean; onRefresh: () => void } {
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([run(), delay(minVisibleMs)]);
    } catch {
      /* surfaced by the underlying actions (e.g. distanceError) */
    } finally {
      setRefreshing(false);
    }
  }, [run, minVisibleMs]);

  return { refreshing, onRefresh };
}
