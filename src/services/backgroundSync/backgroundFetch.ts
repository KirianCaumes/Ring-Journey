/**
 * Native background scheduling via react-native-background-fetch (WorkManager on
 * Android). This is the only place that touches the native module + the concrete
 * Health Connect / notification services, so `runBackgroundSync` stays testable.
 *
 * NOTE on OPPO/ColorOS: the OS heavily throttles background work. Periodic runs
 * may be delayed or skipped unless the app is exempt from battery optimization
 * and allowed to auto-start. The Settings screen points the user there.
 */
import BackgroundFetch, { HeadlessEvent } from 'react-native-background-fetch';
import { runBackgroundSync } from './runBackgroundSync';
import { createStorageService } from '../../storage/storageService';
import { HealthConnectService } from '../healthConnect/HealthConnectService';
import { NotificationService } from '../notifications/NotificationService';

/** Run one sync pass with the real, native-backed services. */
function sync(): Promise<unknown> {
  return runBackgroundSync({
    storage: createStorageService(),
    hc: new HealthConnectService(),
    notifications: new NotificationService(),
  });
}

let configured = false;

/** Register the periodic fetch callback exactly once. */
async function ensureConfigured(): Promise<void> {
  if (configured) return;
  configured = true;
  await BackgroundFetch.configure(
    {
      minimumFetchInterval: 30, // minutes; the OS enforces a ~15-min floor
      stopOnTerminate: false, // keep firing after the app is swiped away
      startOnBoot: true, // reschedule after a reboot
      enableHeadless: true, // allow the headless task (app terminated)
      requiredNetworkType: BackgroundFetch.NETWORK_TYPE_NONE,
    },
    async (taskId: string) => {
      try {
        await sync();
      } catch {
        /* best-effort */
      }
      BackgroundFetch.finish(taskId);
    },
    async (taskId: string) => {
      // OS-issued timeout — finish immediately.
      BackgroundFetch.finish(taskId);
    },
  );
}

/** Turn periodic background sync on/off to match the setting. Best-effort. */
export async function scheduleBackgroundSync(enabled: boolean): Promise<void> {
  try {
    await ensureConfigured();
    if (enabled) await BackgroundFetch.start();
    else await BackgroundFetch.stop();
  } catch {
    /* scheduling is best-effort; never crash the app over it */
  }
}

/** Headless entry — runs when the app process isn't alive. Registered in index.js. */
export async function headlessBackgroundSync(event: HeadlessEvent): Promise<void> {
  const { taskId, timeout } = event;
  if (timeout) {
    BackgroundFetch.finish(taskId);
    return;
  }
  try {
    await sync();
  } catch {
    /* best-effort */
  }
  BackgroundFetch.finish(taskId);
}
