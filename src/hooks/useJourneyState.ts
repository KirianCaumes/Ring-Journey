import { useCallback, useEffect, useMemo, useState } from 'react';
import { createStorageService } from '../storage/storageService';
import { JourneyState, DistanceUnit, ThemeMode, CharacterId } from '../storage/types';
import {
  play,
  pause,
  toggle,
  resetJourney,
  setUnit,
  setBackgroundSync,
  setThemeMode,
  setCharacter,
  setMilestoneNotifications,
  setMilestoneWatermark,
  isPlaying,
} from '../storage/sessions';

const nowISO = () => new Date().toISOString();

export interface JourneyActions {
  play: () => void;
  pause: () => void;
  toggle: () => void;
  reset: () => void;
  setUnit: (u: DistanceUnit) => void;
  setBackgroundSync: (enabled: boolean) => void;
  setThemeMode: (mode: ThemeMode) => void;
  setCharacter: (character: CharacterId) => void;
  setMilestoneNotifications: (enabled: boolean) => void;
  setMilestoneWatermark: (km: number) => void;
  /** Replace the whole state (used by backup import). */
  replaceAll: (state: JourneyState) => void;
}

export interface JourneyStateHook {
  state: JourneyState | null;
  loaded: boolean;
  playing: boolean;
  actions: JourneyActions;
}

/** Loads JourneyState from AsyncStorage and persists every mutation. */
export function useJourneyState(): JourneyStateHook {
  const storage = useMemo(() => createStorageService(), []);
  const [state, setState] = useState<JourneyState | null>(null);

  // Persist, swallowing rejections so a failed write never escapes as an
  // unhandled promise rejection. The in-memory state stays correct for the
  // session; the write simply won't have landed on disk.
  const persist = useCallback(
    (next: JourneyState) => {
      storage.save(next).catch(() => {});
    },
    [storage],
  );

  useEffect(() => {
    let alive = true;
    storage.load().then(s => {
      if (alive) setState(s);
    });
    return () => {
      alive = false;
    };
  }, [storage]);

  const update = useCallback(
    (fn: (s: JourneyState) => JourneyState) => {
      setState(prev => {
        if (!prev) return prev;
        const next = fn(prev);
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const actions = useMemo<JourneyActions>(
    () => ({
      play: () => update(s => play(s, nowISO())),
      pause: () => update(s => pause(s, nowISO())),
      toggle: () => update(s => toggle(s, nowISO())),
      reset: () => update(s => resetJourney(s)),
      setUnit: u => update(s => setUnit(s, u)),
      setBackgroundSync: enabled => update(s => setBackgroundSync(s, enabled)),
      setThemeMode: mode => update(s => setThemeMode(s, mode)),
      setCharacter: character => update(s => setCharacter(s, character)),
      setMilestoneNotifications: enabled =>
        update(s => setMilestoneNotifications(s, enabled)),
      setMilestoneWatermark: km => update(s => setMilestoneWatermark(s, km)),
      replaceAll: next => {
        setState(next);
        persist(next);
      },
    }),
    [update, persist],
  );

  return {
    state,
    loaded: state !== null,
    playing: state ? isPlaying(state) : false,
    actions,
  };
}
