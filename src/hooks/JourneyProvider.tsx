import React, { createContext, useContext, useEffect, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { useJourneyState, JourneyActions } from './useJourneyState';
import { useHealthConnect, HealthConnectHook } from './useHealthConnect';
import { useJourneyProgress } from './useJourneyProgress';
import { useMilestoneNotifications } from './useMilestoneNotifications';
import { HealthConnectService } from '../services/healthConnect/HealthConnectService';
import { IHealthConnectService } from '../services/healthConnect/IHealthConnectService';
import { NotificationService } from '../services/notifications/NotificationService';
import { INotificationService } from '../services/notifications/INotificationService';
import { ProgressResult } from '../progress/progressEngine';
import { JourneySession, JourneyState } from '../storage/types';
import { Theme, ThemeContext } from '../theme/useTheme';
import { lightColors, darkColors } from '../theme/palette';
import { stageTint } from '../theme/stageTint';
import { scheduleBackgroundSync } from '../services/backgroundSync/backgroundFetch';

export interface JourneyContextValue {
  loaded: boolean;
  state: JourneyState | null;
  playing: boolean;
  actions: JourneyActions;
  health: HealthConnectHook;
  notifications: INotificationService;
  progress: ProgressResult;
  walkedKm: number;
  distanceError: string | null;
  refreshDistance: () => Promise<void>;
}

const JourneyContext = createContext<JourneyContextValue | null>(null);

const NO_SESSIONS: JourneySession[] = [];

export interface JourneyProviderProps {
  children: React.ReactNode;
  /** Inject a fake service for tests / emulator dev. Defaults to the real one. */
  service?: IHealthConnectService;
  /** Inject a fake notification service for tests. Defaults to the real one. */
  notifications?: INotificationService;
}

export function JourneyProvider({ children, service, notifications }: JourneyProviderProps) {
  const hc = useMemo<IHealthConnectService>(
    () => service ?? new HealthConnectService(),
    [service],
  );
  const notifier = useMemo<INotificationService>(
    () => notifications ?? new NotificationService(),
    [notifications],
  );

  const { state, loaded, playing, actions } = useJourneyState();
  const health = useHealthConnect(hc);

  const sessions = state?.sessions ?? NO_SESSIONS;
  // Before the stored sessions load, a read would report (and cache) 0 km.
  const enabled = loaded && health.availability === 'available' && health.granted;
  const { walkedKm, progress, hasRead, error, refresh } = useJourneyProgress(
    sessions,
    hc,
    enabled,
    playing,
  );

  // Keep the periodic background-sync job aligned with the setting.
  const backgroundSyncEnabled = state?.settings.backgroundSyncEnabled ?? false;
  useEffect(() => {
    if (loaded) scheduleBackgroundSync(backgroundSyncEnabled);
  }, [loaded, backgroundSyncEnabled]);

  // Fire milestone notifications as landmarks are crossed (played distance only).
  useMilestoneNotifications({
    walkedKm,
    hasRead: loaded && hasRead,
    notificationsEnabled: state?.settings.milestoneNotificationsEnabled ?? true,
    watermarkKm: state?.settings.milestoneWatermarkKm,
    unit: state?.settings.unit ?? 'km',
    notifications: notifier,
    setWatermark: actions.setMilestoneWatermark,
  });

  const value = useMemo<JourneyContextValue>(
    () => ({
      loaded,
      state,
      playing,
      actions,
      health,
      notifications: notifier,
      progress,
      walkedKm,
      distanceError: error,
      refreshDistance: refresh,
    }),
    [loaded, state, playing, actions, health, notifier, progress, walkedKm, error, refresh],
  );

  const system = useColorScheme();
  const mode = state?.settings.themeMode ?? 'system';
  const scheme = mode === 'system' ? (system === 'dark' ? 'dark' : 'light') : mode;
  const stage = progress.currentStage.stage;
  const theme = useMemo<Theme>(
    () => ({
      // Shift the accent to match where the traveller currently is on the road.
      colors: stageTint(scheme === 'dark' ? darkColors : lightColors, scheme, stage),
      scheme,
      mode,
      setMode: actions.setThemeMode,
    }),
    [scheme, stage, mode, actions],
  );

  return (
    <JourneyContext.Provider value={value}>
      <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>
    </JourneyContext.Provider>
  );
}

export function useJourney(): JourneyContextValue {
  const ctx = useContext(JourneyContext);
  if (!ctx) throw new Error('useJourney must be used within a JourneyProvider');
  return ctx;
}
