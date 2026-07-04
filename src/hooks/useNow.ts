import { useEffect, useState } from 'react';

/**
 * Returns the current epoch ms and re-renders on a fixed interval, so a
 * rendered relative-time label ("just now" → "2m ago") ages correctly even
 * while the screen sits idle. Default cadence is one minute.
 */
export function useNow(intervalMs = 60_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
