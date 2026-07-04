# Pull-to-refresh + "Updated Xm ago" sync indicator

**Date:** 2026-07-04
**Status:** Approved (design)

## Background

Distance is read from Health Connect (HC). The app already re-reads on app
foreground (`AppState 'active'`), on mount, on fresh permission grant, and on a
60s tick while playing. This was verified working on-device (2026-07-04): the
foreground listener fires, `refresh()` runs, and the HC read succeeds every
time.

The problem is **perception, not mechanism**:

1. HC data latency — the read returns the same value until Google Health pushes
   new distance into HC, so the number often doesn't move.
2. The refresh is **invisible** — no spinner, no "last updated" feedback — so
   even though it runs on every return, it reads as "nothing is refreshing."

This feature makes the refresh **user-controllable and visible**. It does not
change *when* auto-refresh happens.

## Goals

- Let the user force a Health Connect re-read on demand (pull-to-refresh).
- Continuously show when the last successful read happened, so the app visibly
  proves it is reading even when HC has no new distance.

## Non-goals

- No change to the existing auto-refresh triggers (foreground, mount, fresh
  grant, 60s play tick stay exactly as they are).
- No pull-to-refresh on the Settings screen.
- No persisted sync history; no "sync failed" toast beyond the existing error
  banner.

## Design

### 1. Track the last successful read time — `src/hooks/useJourneyProgress.ts`

- Add state `lastUpdatedAt: number | null` (epoch ms).
- Set it to `Date.now()` **only inside the success branch** of `refresh()`,
  after `setWalkedKm(km)` / `setHasRead(true)`. Never set it in the `catch`, so
  it always reflects the last *good* sync.
- Guard with the existing `gen`/`readLanded` machinery — only the committing
  read updates it (i.e., set it in the same block already gated by
  `if (my !== gen.current) return;`).
- In-memory only (no persistence): a fresh read fires on every app open, so the
  timestamp is re-established within moments of launch.
- Add `lastUpdatedAt` to the `JourneyProgressHook` return type.

### 2. Expose through context — `src/hooks/JourneyProvider.tsx`

- Add `lastUpdatedAt: number | null` to `JourneyContextValue`.
- Wire it from the `useJourneyProgress` result into the memoized context value
  (add to the value object and its dependency array).

### 3. Relative-time formatting — `src/utils/format.ts` + `src/hooks/useNow.ts`

- New pure helper `formatRelativeTime(fromMs: number, nowMs: number): string`:
  - `< 45s`  → `"just now"`
  - `< 60m`  → `"{m}m ago"`
  - `< 24h`  → `"{h}h ago"`
  - `< 48h`  → `"yesterday"`
  - else     → `"{d}d ago"`
  - Pure and deterministic (takes `nowMs` as an argument) → unit-testable.
- New hook `useNow(intervalMs = 60_000): number` returns the current epoch ms
  and re-renders on an interval so a rendered relative label ages correctly
  even while the screen is idle. Cleans up its interval on unmount.

### 4. Pull-to-refresh — `src/screens/TimelineScreen.tsx`

- Add a themed `RefreshControl` to the `SectionList` via the `refreshControl`
  prop, styled from `useTheme()` (`tintColor` = accent for iOS; `colors={[accent]}`
  and `progressBackgroundColor` = surface for Android).
- Local state `refreshing: boolean`.
- `onRefresh` handler:
  1. `setRefreshing(true)`
  2. `await Promise.all([refreshDistance(), health.refresh(), delay(400)])`
     — the ~400ms floor makes the spinner perceptible since the HC read is
     ~70ms; `health.refresh()` re-checks availability/permission (cheap, and
     catches a just-granted permission).
  3. `setRefreshing(false)` (in a `finally`, so a rejection can't wedge the
     spinner).
- Compute the label here (keeps `JourneyHeader` presentational):
  `const now = useNow(); const lastUpdatedLabel = lastUpdatedAt == null ? null : formatRelativeTime(lastUpdatedAt, now);`
- Pass `lastUpdatedLabel` to `JourneyHeader`.

### 5. The "Updated" line — `src/components/timeline/JourneyHeader.tsx`

- Add prop `lastUpdatedLabel: string | null`.
- Render a subtle row **under the progress track**: a small ↻ glyph +
  `variant="caption" tone="inkFaint"` text reading `Updated {label}`.
- When `lastUpdatedLabel` is `null` (no successful read yet), render nothing.
- Icon: check `src/components/common/Glyph` for a refresh/sync glyph. If one
  exists, use it; if not, add a minimal one, or fall back to no icon (text
  only). This choice is left to implementation and does not affect the layout
  contract.

## Edge cases

- **Before first read** (`lastUpdatedAt == null`): the line is hidden.
- **Read fails**: `lastUpdatedAt` is unchanged, so the line keeps showing the
  last good time; the existing "Couldn't read distance" banner communicates the
  failure.
- **Not enabled** (no permission): `refreshDistance()` early-returns;
  `health.refresh()` still re-checks permission. The line stays hidden. The
  existing grant banner is unaffected.
- **Overlapping reads** (pull + tick + foreground): handled by the existing
  `gen` monotonic-id guard; only the newest read commits, and only a committing
  read updates `lastUpdatedAt`.

## Acceptance criteria

- Pulling down on the timeline shows a spinner for at least ~400ms and triggers
  a Health Connect re-read.
- After any successful read (manual or automatic), the header shows
  `Updated just now`, which ages to `Xm ago` / `Xh ago` over time without
  further interaction.
- If a read fails, the displayed "Updated" time does not change.
- No regression to existing auto-refresh (foreground / mount / fresh-grant /
  60s play tick).

## Testing

- Unit-test `formatRelativeTime` at each boundary (just now / minutes / hours /
  yesterday / days).
- Extend `useJourneyProgress` coverage: `lastUpdatedAt` is set on a successful
  read and remains unchanged after a failed read.
