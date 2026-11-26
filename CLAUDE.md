# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Ring Journey is a **bare React Native 0.85 (TypeScript) Android app** that turns real-world walking, read from Android Health Connect, into progress along the ~2,846 km route from Bag End to Mount Doom. Local-only, no accounts, no backend. See `README.md` for the product overview and the device install / release-build walkthrough.

## Commands

```bash
npm install --legacy-peer-deps   # the --legacy-peer-deps flag is required

npm test                         # jest (18 suites)
npx jest src/__tests__/progressEngine.test.ts   # a single suite
npm test -- -t "overshoot"       # a single test by name
npx tsc --noEmit                 # typecheck (not a package.json script — run directly)
npm run lint                     # eslint

npm run build:data               # regenerate src/data/milepostsData.ts from the .md source

npm start                        # Metro
npm run android                  # run on a connected device (needs Metro)
npm run apk:release              # self-contained release APK -> android/app/build/outputs/apk/release/
npm run apk:debug                # debug APK (needs Metro + device)
```

Gradle builds require **JDK 17** (Gradle 9); the `apk:*` scripts already set `JAVA_HOME`. `minSdkVersion` is **26** (Health Connect requires it). App id / namespace: `com.lotrjourney`.

## Architecture

The codebase is built around a **pure core wrapped in mockable service seams**, composed by a single React context. Understand these layers before changing anything:

### The pure core (no React, no native modules, no storage — time is always passed in)
These modules are deterministic and carry the bulk of the test suite. Never call `Date.now()`/`new Date()` inside them — callers pass `now`/ISO strings in:
- `progress/progressEngine.ts` — maps walked-km onto stage / milepost / percentages. The heart of the app.
- `storage/sessions.ts` — the session state machine (play/pause/reset reducers) and `normalizeSessions` (invariant: sessions ordered, non-overlapping, **≤1 open** where `end === null`).
- `services/distance/computeJourneyDistance.ts` — sums the Health Connect Distance aggregate over **active intervals only**, so paused gaps never count.
- `progress/milestones.ts`, `progress/celebration.ts`, `components/share/shareSummary.ts`, `utils/format.ts`.

### Service seams (interface + real + mock)
Anything touching a native module lives behind an interface so the rest of the app stays platform-agnostic and testable:
- `services/healthConnect/` — `IHealthConnectService` + `HealthConnectService` (real) + `MockHealthConnectService`.
- `services/notifications/` — `INotificationService` + real + mock.
- `storage/storageService.ts` — `StorageService` over AsyncStorage.

`JourneyProvider` accepts injected `service` / `notifications` props; tests and emulator dev pass mocks (emulators have no step sensor).

### State & composition
- The **entire app state** (`JourneyState`: sessions + settings + schemaVersion) is one JSON blob in AsyncStorage. `storageService.migrate()` defensively repairs partial/corrupt data on load.
- `useJourneyState` loads that blob and persists **every mutation** by running it through the pure `sessions.ts` reducers.
- `hooks/JourneyProvider.tsx` is the **single source of truth**: it composes `useJourneyState` + `useHealthConnect` + `useJourneyProgress` + `useMilestoneNotifications` into one `useJourney()` context consumed by the two screens (`TimelineScreen`, `SettingsScreen`).
- `useJourneyProgress` re-reads distance on foreground and on a 60s tick while playing. It uses a **generation counter** so overlapping reads don't clobber each other, and seeds the header from `storage/distanceCache.ts` (last-good km) so it never flashes 0 while a read is in flight.

### Background sync
`services/backgroundSync/runBackgroundSync.ts` is pure orchestration over injected services, reused by both the headless task (registered in `index.js` via `react-native-background-fetch`) and the foreground path. It mirrors foreground milestone behaviour through a **watermark** (`settings.milestoneWatermarkKm` = highest played km already checked), seeded silently on the first read so already-passed landmarks don't all fire at once.

### Journey model (the key domain concept)
Progress is **not** "cumulative Health Connect distance." It's the sum of Health Connect Distance over the intervals when the journey was *playing*. The journey starts the moment Play is first pressed; pausing closes the open session; distance during paused gaps is never queried. This is why a fresh walk only shows up after a new activity is recorded in Health Connect **and** the app refreshes.

## Data pipeline gotchas

- `scripts/buildMileposts.js` parses `Ring_Journey_Detailed_Mileposts_KM.md` and emits `src/data/milepostsData.ts` as **plain TS `export const` literals — not JSON**. Importing a JSON module resolved to `undefined` under Hermes + inline-requires, so the data is inlined. Regenerate with `npm run build:data`; `src/data/mileposts.ts` is the typed wrapper. Invariants (monotonic `absKm`, etc.) are guarded by `mileposts.integrity.test`.
- **Release JS bundles can go stale.** Gradle's `createBundleReleaseJsAndAssets` sometimes prints `UP-TO-DATE` and ships the previous JS despite `src/` changes. Before a release build that must include JS changes, delete the generated bundle (see `README.md` for the exact `rm -rf` paths) and confirm the log shows the task *executed*.

## Conventions

- Prettier: `singleQuote`, `trailingComma: all`, `arrowParens: avoid`. ESLint extends `@react-native`. TypeScript `strict`.
- Theming is runtime light/dark via a `useTheme()` hook over two semantic palettes in `theme/` — read colors from the hook, don't hardcode.
- Icons are SVG: `MapIcon` (line-art landmarks) and `CharacterSprite` (pixel-art characters) in `components/common/`.
