import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
} from 'react';
import { useJourneyState, JourneyActions } from './useJourneyState';
import { useHealthConnect, HealthConnectHook } from './useHealthConnect';
import { useJourneyProgress } from './useJourneyProgress';
import { useMilestoneNotifications } from './useMilestoneNotifications';
import { HealthConnectService } from '../services/healthConnect/HealthConnectService';
import { IHealthConnectService } from '../services/healthConnect/IHealthConnectService';
import { NotificationService } from '../services/notifications/NotificationService';
import { INotificationService } from '../services/notifications/INotificationService';
import { ProgressResult } from '../progress/progressEngine';
import { JourneyState } from '../storage/types';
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
  loadingDistance: boolean;
  distanceError: string | null;
  /** Epoch ms of the last successful distance read; null until one lands. */
  lastUpdatedAt: number | null;
  refreshDistance: () => Promise<void>;
}

const JourneyContext = createContext<JourneyContextValue | null>(null);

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

  const sessions = state?.sessions ?? [];
  const enabled = health.availability === 'available' && health.granted;
  const { walkedKm, progress, loading, hasRead, error, lastUpdatedAt, refresh } =
    useJourneyProgress(sessions, hc, enabled, playing);

  // Re-read distance once permission is freshly granted.
  useEffect(() => {
    if (enabled) refresh();
  }, [enabled, refresh]);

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
      loadingDistance: loading,
      distanceError: error,
      lastUpdatedAt,
      refreshDistance: refresh,
    }),
    [loaded, state, playing, actions, health, notifier, progress, walkedKm, loading, error, lastUpdatedAt, refresh],
  );

  return <JourneyContext.Provider value={value}>{children}</JourneyContext.Provider>;
}

export function useJourney(): JourneyContextValue {
  const ctx = useContext(JourneyContext);
  if (!ctx) throw new Error('useJourney must be used within a JourneyProvider');
  return ctx;
}
