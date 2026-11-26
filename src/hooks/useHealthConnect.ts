import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import {
  HCAvailability,
  HCPermissionResult,
  IHealthConnectService,
} from '../services/healthConnect/IHealthConnectService';

export interface HealthConnectHook {
  availability: HCAvailability | null; // null while first checking
  granted: boolean;
  checking: boolean;
  refresh: () => Promise<void>;
  request: (includeBackground?: boolean) => Promise<HCPermissionResult>;
  openSettings: () => void;
}

/** Tracks Health Connect availability + Distance-read permission. */
export function useHealthConnect(hc: IHealthConnectService): HealthConnectHook {
  const [availability, setAvailability] = useState<HCAvailability | null>(null);
  const [granted, setGranted] = useState(false);
  const [checking, setChecking] = useState(true);

  const refresh = useCallback(async () => {
    setChecking(true);
    try {
      const a = await hc.init();
      setAvailability(a);
      setGranted(a === 'available' ? await hc.hasPermissions() : false);
    } catch {
      setAvailability('unsupported');
      setGranted(false);
    } finally {
      setChecking(false);
    }
  }, [hc]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Re-check availability + permission when the app returns to the foreground, so
  // access revoked in system settings is detected and the grant banner re-appears.
  useEffect(() => {
    const sub = AppState.addEventListener('change', s => {
      if (s === 'active') refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  const request = useCallback(
    async (includeBackground = false): Promise<HCPermissionResult> => {
      try {
        const result = await hc.requestPermissions(includeBackground);
        setGranted(result === 'granted');
        return result;
      } catch {
        // Never let a native rejection escape as an unhandled promise (crash).
        setGranted(false);
        return 'denied';
      }
    },
    [hc],
  );

  return useMemo(
    () => ({
      availability,
      granted,
      checking,
      refresh,
      request,
      openSettings: () => hc.openSettings(),
    }),
    [availability, granted, checking, refresh, request, hc],
  );
}
