import {
  emptyState,
  isPlaying,
  play,
  pause,
  toggle,
  resetJourney,
  setThemeMode,
  setCharacter,
  journeyStart,
  normalizeSessions,
  activeIntervals,
} from '../storage/sessions';
import { JourneyState } from '../storage/types';

const T = (h: number) => `2026-06-30T${String(h).padStart(2, '0')}:00:00.000Z`;

const openCount = (s: JourneyState) => s.sessions.filter(x => x.end === null).length;

describe('session reducers', () => {
  it('first play starts a session at the moment Play is pressed (no date picker)', () => {
    const s = play(emptyState(), T(9));
    expect(s.sessions).toHaveLength(1);
    expect(s.sessions[0].start).toBe(T(9));
    expect(s.sessions[0].end).toBeNull();
    expect(isPlaying(s)).toBe(true);
    expect(journeyStart(s)).toBe(T(9));
  });

  it('playing while already playing is a no-op', () => {
    const s1 = play(emptyState(), T(9));
    const s2 = play(s1, T(10));
    expect(s2.sessions).toHaveLength(1);
  });

  it('pause closes the open session at now', () => {
    const s = pause(play(emptyState(), T(9)), T(12));
    expect(s.sessions).toHaveLength(1);
    expect(s.sessions[0].end).toBe(T(12));
    expect(isPlaying(s)).toBe(false);
  });

  it('resume after pause opens a new session at now', () => {
    let s = play(emptyState(), T(9));
    s = pause(s, T(12));
    s = play(s, T(14)); // resume
    expect(s.sessions).toHaveLength(2);
    expect(s.sessions[1].start).toBe(T(14));
    expect(isPlaying(s)).toBe(true);
  });

  it('preserves invariants across a play/pause/play/pause sequence', () => {
    let s = emptyState();
    s = play(s, T(8));
    s = pause(s, T(9));
    s = play(s, T(10));
    s = pause(s, T(11));
    s = toggle(s, T(12)); // play
    expect(openCount(s)).toBeLessThanOrEqual(1);
    for (let i = 1; i < s.sessions.length; i++) {
      expect(s.sessions[i].start >= s.sessions[i - 1].start).toBe(true);
      const prevEnd = s.sessions[i - 1].end;
      expect(prevEnd === null || prevEnd <= s.sessions[i].start).toBe(true);
    }
  });

  it('resetJourney clears sessions', () => {
    let s = play(emptyState(), T(9));
    s = resetJourney(s);
    expect(s.sessions).toHaveLength(0);
    expect(journeyStart(s)).toBeNull();
  });

  it('setThemeMode and setCharacter update settings', () => {
    let s = emptyState();
    expect(s.settings.themeMode).toBe('system');
    expect(s.settings.character).toBe('frodo');
    s = setThemeMode(s, 'dark');
    s = setCharacter(s, 'gandalf');
    expect(s.settings.themeMode).toBe('dark');
    expect(s.settings.character).toBe('gandalf');
  });

  it('normalizeSessions enforces at most one open session', () => {
    const messy = normalizeSessions([
      { id: 'b', start: T(10), end: null },
      { id: 'a', start: T(8), end: null },
    ]);
    expect(messy.map(s => s.start)).toEqual([T(8), T(10)]); // sorted
    expect(messy.filter(s => s.end === null)).toHaveLength(1); // only last open
    expect(messy[0].end).toBe(T(10)); // earlier open closed at next start
  });

  it('activeIntervals fills the open session end with now', () => {
    const s = play(emptyState(), T(9));
    const intervals = activeIntervals(s.sessions, T(15));
    expect(intervals).toEqual([{ start: T(9), end: T(15) }]);
  });
});
