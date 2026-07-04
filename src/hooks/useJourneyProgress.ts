import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { computeJourneyDistanceKm } from '../services/distance/computeJourneyDistance';
import { computeProgress, ProgressResult } from '../progress/progressEngine';
import { IHealthConnectService } from '../services/healthConnect/IHealthConnectService';
import { JourneySession } from '../storage/types';
import { loadCachedKm, saveCachedKm } from '../storage/distanceCache';

export interface JourneyProgressHook {
  walkedKm: number;
  progress: ProgressResult;
  loading: boolean;
  /** True once at least one distance read has succeeded (0 km counts). */
  hasRead: boolean;
  error: string | null;
  /** Epoch ms of the last successful read; null until one has landed. */
  lastUpdatedAt: number | null;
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
  const [lastUpdatedAt, setLastUpdatedAt] = useState<number | null>(null);
  const lastKm = useRef(0);
  // Monotonic id so overlapping reads (foreground + tick + fresh-grant) don't
  // clobber each other: only the newest read is allowed to commit its result.
  const gen = useRef(0);
  // Once a real read lands, the cached seed must never overwrite it.
  const readLanded = useRef(false);

  const refresh = useCallback(async () => {
    if (!enabled) return;
    const my = ++gen.current;
    setLoading(true);
    setError(null);
    try {
      const km = await computeJourneyDistanceKm(sessions, hc);
      if (my !== gen.current) return; // superseded by a newer read
      lastKm.current = km;
      readLanded.current = true;
      setWalkedKm(km);
      setHasRead(true);
      setLastUpdatedAt(Date.now()); // only on success → reflects the last good read
      saveCachedKm(km); // fire-and-forget: seeds the next app open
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

  // Show the last known distance instantly on open, so the header doesn't flash
  // 0 km while the (slower) Health Connect read is in flight. Never overrides a
  // read that has already landed.
  useEffect(() => {
    let cancelled = false;
    loadCachedKm().then(cached => {
      if (cancelled || cached == null || readLanded.current) return;
      lastKm.current = cached;
      setWalkedKm(cached);
    });
    return () => {
      cancelled = true;
    };
  }, []);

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

  return { walkedKm, progress, loading, hasRead, error, lastUpdatedAt, refresh };
}
