/**
 * Pure session state machine. All functions take time as an argument (no
 * Date.now inside) so they are deterministic and unit-tested.
 *
 * Invariant (enforced by normalizeSessions): sessions are ordered by start,
 * non-overlapping, and at most one is open (end === null).
 */
import {
  JourneySession,
  JourneyState,
  Settings,
  SCHEMA_VERSION,
  DistanceUnit,
  ThemeMode,
  CharacterId,
} from './types';

export const DEFAULT_SETTINGS = (): Settings => ({
  backgroundSyncEnabled: false,
  unit: 'km',
  themeMode: 'system',
  character: 'frodo',
  milestoneNotificationsEnabled: true,
  // milestoneWatermarkKm left undefined: seeded on the first read.
});

export const emptyState = (): JourneyState => ({
  sessions: [],
  settings: DEFAULT_SETTINGS(),
  schemaVersion: SCHEMA_VERSION,
});

export const isPlaying = (state: JourneyState): boolean =>
  state.sessions.some(s => s.end === null);

/** Sort, enforce ≤1 open session, and clamp overlaps. */
export function normalizeSessions(sessions: JourneySession[]): JourneySession[] {
  const sorted = sessions
    .filter(s => s && typeof s.start === 'string')
    .slice()
    .sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));

  for (let i = 0; i < sorted.length - 1; i++) {
    const next = sorted[i + 1];
    // only the last session may stay open
    if (sorted[i].end === null) {
      sorted[i] = { ...sorted[i], end: next.start };
    }
    // no overlap: clamp end to the next start
    if (sorted[i].end !== null && (sorted[i].end as string) > next.start) {
      sorted[i] = { ...sorted[i], end: next.start };
    }
  }
  return sorted;
}

/**
 * Begin (first time) or resume (after a pause) the journey. The journey's start
 * is simply when Play is first pressed — there is no separate start-date picker.
 */
export function play(state: JourneyState, nowISO: string): JourneyState {
  if (isPlaying(state)) return state;
  const fresh: JourneySession = { id: `sess-${nowISO}`, start: nowISO, end: null };
  return { ...state, sessions: normalizeSessions([...state.sessions, fresh]) };
}

/** Pause: close the open session at `nowISO`. */
export function pause(state: JourneyState, nowISO: string): JourneyState {
  if (!isPlaying(state)) return state;
  const sessions = state.sessions.map(s => (s.end === null ? { ...s, end: nowISO } : s));
  return { ...state, sessions: normalizeSessions(sessions) };
}

export function toggle(state: JourneyState, nowISO: string): JourneyState {
  return isPlaying(state) ? pause(state, nowISO) : play(state, nowISO);
}

/** Wipe progress; the next Play starts a fresh journey. */
export function resetJourney(state: JourneyState): JourneyState {
  return { ...state, sessions: [] };
}

export function setUnit(state: JourneyState, unit: DistanceUnit): JourneyState {
  return { ...state, settings: { ...state.settings, unit } };
}

export function setBackgroundSync(state: JourneyState, enabled: boolean): JourneyState {
  return { ...state, settings: { ...state.settings, backgroundSyncEnabled: enabled } };
}

export function setThemeMode(state: JourneyState, themeMode: ThemeMode): JourneyState {
  return { ...state, settings: { ...state.settings, themeMode } };
}

export function setCharacter(state: JourneyState, character: CharacterId): JourneyState {
  return { ...state, settings: { ...state.settings, character } };
}

export function setMilestoneNotifications(
  state: JourneyState,
  enabled: boolean,
): JourneyState {
  return {
    ...state,
    settings: { ...state.settings, milestoneNotificationsEnabled: enabled },
  };
}

export function setMilestoneWatermark(state: JourneyState, km: number): JourneyState {
  return { ...state, settings: { ...state.settings, milestoneWatermarkKm: km } };
}

/** The ISO instant the journey began (first Play), or null if never started. */
export function journeyStart(state: JourneyState): string | null {
  return state.sessions.length > 0 ? state.sessions[0].start : null;
}

/** The intervals to query Health Connect over. Open session ends at `nowISO`. */
export function activeIntervals(
  sessions: JourneySession[],
  nowISO: string,
): { start: string; end: string }[] {
  return sessions.map(s => ({ start: s.start, end: s.end ?? nowISO }));
}
