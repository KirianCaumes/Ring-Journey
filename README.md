# Ring Journey 🌋💍

Walk the road of the One Ring. A local-only Android app that turns your
real-world walking into progress along the journey from **Bag End to Mount Doom**
(≈2,846 km, 4 stages, 192 mileposts), drawn as a vertical timeline with a
character of your choice walking the road.

> Package id: `com.lotrjourney` · RN component: `LotrJourney`. Launcher name: **Ring Journey**.

- **Reads distance from Android Health Connect** — the OS counts your steps /
  distance 24/7 on its low-power sensor; the app just reads the cumulative
  **Distance** aggregate. Optional **background sync**
  (`READ_HEALTH_DATA_IN_BACKGROUND`) lets it read while closed on Android 15+.
- **Play / Pause the journey** (in Settings) — the journey starts the moment you
  first press **Play**; while paused, real distance doesn't advance the route.
  Progress = sum of Health Connect distance over the active intervals only.
- **Pick your character** — Frodo, Sam, Gollum, or Gandalf (original pixel-art
  sprites); the chosen one marks your current position on the timeline.
- **Light / dark theme** — a "Paper & forest" palette that follows the system, or
  a manual toggle.
- **Journey-complete celebration** when you reach the Sammath Naur.
- **km / mi**, **all data on-device** (AsyncStorage), **no account**.

## Stack

Bare React Native **0.85.3** (TypeScript) · React 19 · Hermes + New Architecture ·
`react-native-health-connect` · `react-native-svg` (line-art landmark icons,
pixel-art character sprites, timeline rail) · `@react-navigation/native-stack` ·
`@react-native-async-storage/async-storage` · `react-native-safe-area-context`.
Runtime light/dark theming via a `useTheme()` hook over two semantic palettes.
Serifs: Cardo + Marcellus SC (bundled, OFL).

`minSdkVersion 26` (Health Connect requires it). Health Connect is built into
Android 14+; on Android 13 and below the user installs the Health Connect app.

## Project layout

```
src/
  data/         milepostsData.ts (generated: STAGES/MILEPOSTS/TOTAL_KM literals) + mileposts.ts (typed wrapper + MapIconName)
  progress/     progressEngine.ts  (pure: km -> stage/milepost/% — fully tested)
  storage/      types.ts + sessions.ts (pure reducers) + storageService.ts (AsyncStorage)
  services/     healthConnect/ (IHealthConnectService + real + mock), distance/
  hooks/        useJourneyState / useHealthConnect / useJourneyProgress + JourneyProvider
  theme/        palette.ts (light/dark) · useTheme.ts · spacing.ts · typography.ts
  components/
    common/     AppBackground · Banner · ThemedText · Glyph · MapIcon (line-art) · CharacterSprite (pixel-art)
    timeline/   JourneyHeader · StageHeader · MilepostNode (+ integrated rail) · PositionMarker · CompletionCelebration
  screens/      TimelineScreen · SettingsScreen
scripts/        buildMileposts.js  (parses the Atlas markdown -> src/data/milepostsData.ts)
```

## Develop

```bash
npm install --legacy-peer-deps

npm test            # unit tests: progress engine, sessions, distance, dataset,
                    #   storage migrate, milestone notifications, share summary
npx tsc --noEmit    # typecheck
npm run lint

npm run build:data  # regenerate src/data/milepostsData.ts from the .md source
```

The route comes from `Ring_Journey_Detailed_Mileposts_KM.md`. The build script
remaps each leg onto its canonical cumulative span so `absKm` is strictly
monotonic (the source's stated cumulative totals don't equal the per-leg sums),
strips stray date/time bookkeeping out of the descriptions, and emits the data as
a plain TS module of `export const` literals (`milepostsData.ts`) — **not** JSON.
Importing a JSON module resolved to `undefined` under Hermes + inline-requires, so
the data is inlined instead.

## Build the Android app (JDK 17 required for Gradle 9)

```bash
# self-contained release APK (no Metro needed) — best for installing on a phone
npm run apk:release
#   -> android/app/build/outputs/apk/release/app-release.apk

# or a debug APK (needs Metro + a connected device)
npm run apk:debug
npm start           # Metro, in a second terminal
```

Both scripts set `JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64`.

> **The release JS bundle can go stale.** Gradle's `createBundleReleaseJsAndAssets`
> task doesn't reliably detect `src/` changes — it prints `UP-TO-DATE` and ships
> the *previous* JS. Before a release build that must include JS changes, delete
> the generated bundle so the task re-runs, and confirm the log shows it
> **executed** (not `UP-TO-DATE`):
> ```bash
> rm -rf android/app/build/generated/assets/react/release \
>        android/app/build/intermediates/{assets,merged_assets}/release
> ```
> `metro.config.js` sets `resetCache: true`, but that alone isn't sufficient.
> (Native resource changes like the launcher label in `res/values/strings.xml`
> don't touch the JS bundle and don't need this.)

## Install on your phone (WSL2 + Windows)

1. Connect the phone, enable **USB debugging**, accept the authorization prompt.
   Confirm `adb devices` lists it (run adb on Windows, or bridge into WSL2 via
   `usbipd-win`).
2. Install the APK:
   ```bash
   adb install android/app/build/outputs/apk/release/app-release.apk
   ```
   Some OEM launchers (e.g. OPPO / ColorOS) hang on `adb install` waiting for an
   on-screen confirmation and **block installs while the screen is locked**.
   Unlock the phone first; if it still hangs, push + install instead:
   ```bash
   adb push android/app/build/outputs/apk/release/app-release.apk /data/local/tmp/app.apk
   adb shell pm install -r -d /data/local/tmp/app.apk
   ```
3. On first launch, grant **Health Connect → Distance** read access when prompted.
   Then open **Settings**, press **Play** to start counting, and pick your theme
   and character there.

**Testing without a phone:** emulators have no step sensor. Inject distance with
the Health Connect Toolbox, or run with a `MockHealthConnectService` (the
`JourneyProvider` accepts an injected `service` prop for dev).
