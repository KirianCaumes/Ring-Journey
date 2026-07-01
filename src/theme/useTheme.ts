/**
 * Resolves the active palette from the user's theme-mode setting and the OS
 * color scheme. No separate provider — it reads the existing JourneyProvider.
 */
import { useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { useJourney } from '../hooks/JourneyProvider';
import { ThemeMode } from '../storage/types';
import { Palette, lightColors, darkColors } from './palette';
import { stageTint } from './stageTint';

export interface Theme {
  colors: Palette;
  scheme: 'light' | 'dark';
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
}

export function useTheme(): Theme {
  const { state, actions, progress } = useJourney();
  const system = useColorScheme();
  const mode: ThemeMode = state?.settings.themeMode ?? 'system';
  const scheme: 'light' | 'dark' =
    mode === 'system' ? (system === 'dark' ? 'dark' : 'light') : mode;
  const stage = progress.currentStage.stage;
  // Shift the accent to match where the traveller currently is on the road.
  // Memoized so `colors` keeps a stable identity across renders (only scheme or
  // stage can change it) — otherwise every `useMemo(() => makeStyles(colors))`
  // downstream cache-misses and rebuilds its StyleSheet on every re-render.
  const colors = useMemo(
    () => stageTint(scheme === 'dark' ? darkColors : lightColors, scheme, stage),
    [scheme, stage],
  );
  return {
    colors,
    scheme,
    mode,
    setMode: actions.setThemeMode,
  };
}
