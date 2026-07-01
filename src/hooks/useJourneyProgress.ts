import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { computeJourneyDistanceKm } from '../services/distance/computeJourneyDistance';
import { computeProgress, ProgressResult } from '../progress/progressEngine';
import { IHealthConnectService } from '../services/healthConnect/IHealthConnectService';
import { JourneySession } from '../storage/types';

export interface JourneyProgressHook {
  walkedKm: number;
  progress: ProgressResult;
  loading: boolean;
  /** True once at least one distance read has succeeded (0 km counts). */
  hasRead: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

const TICK_MS = 60_000; // while playing, re-read so the open session advances

/**
 * Reads total distance from Health Connect over the active sessions and maps it
 * to a ProgressResult. Re-reads on app foreground and on a slow tick while
 * playing. Keeps the last good distance if a read fails.
 */
export function useJourneyProgress(
  sessions: JourneySession[],
  hc: IHealthConnectService,
  enabled: boolean,
  playing: boolean,
): JourneyProgressHook {
  const [walkedKm, setWalkedKm] = useState(0);
  const [loading, setLoading] = useState(false);
  const [hasRead, setHasRead] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastKm = useRef(0);
  // Monotonic id so overlapping reads (foreground + tick + fresh-grant) don't
  // clobber each other: only the newest read is allowed to commit its result.
  const gen = useRef(0);

  const refresh = useCallback(async () => {
    if (!enabled) return;
    const my = ++gen.current;
    setLoading(true);
    setError(null);
    try {
      const km = await computeJourneyDistanceKm(sessions, hc);
      if (my !== gen.current) return; // superseded by a newer read
      lastKm.current = km;
      setWalkedKm(km);
      setHasRead(true);
    } catch (e) {
      if (my !== gen.current) return;
      setError(e instanceof Error ? e.message : String(e));
      setWalkedKm(lastKm.current); // keep last good value
    } finally {
      if (my === gen.current) setLoading(false);
    }
  }, [sessions, hc, enabled]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Re-read whenever the app returns to the foreground.
  useEffect(() => {
    const sub = AppState.addEventListener('change', s => {
      if (s === 'active') refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  // While playing, tick so the open session's `now` keeps advancing.
  useEffect(() => {
    if (!playing || !enabled) return;
    const id = setInterval(() => refresh(), TICK_MS);
    return () => clearInterval(id);
  }, [playing, enabled, refresh]);

  const progress = useMemo(() => computeProgress(walkedKm), [walkedKm]);

  return { walkedKm, progress, loading, hasRead, error, refresh };
}
