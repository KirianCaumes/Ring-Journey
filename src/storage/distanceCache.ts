/**
 * A tiny best-effort cache of the last known walked distance (km). Read on app
 * open so the UI shows your previous progress instantly, instead of flashing 0 km
 * until the (slower) Health Connect read returns. Never throws.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from './keys';

/** The last cached distance in km, or null if none / unreadable. */
export async function loadCachedKm(): Promise<number | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.cachedKm);
    if (raw == null) return null;
    const km = Number(raw);
    return Number.isFinite(km) && km >= 0 ? km : null;
  } catch {
    return null;
  }
}

/** Persist the latest distance. Ignores invalid values and any storage error. */
export async function saveCachedKm(km: number): Promise<void> {
  if (!Number.isFinite(km) || km < 0) return;
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.cachedKm, String(km));
  } catch {
    /* best-effort: a failed cache write just means one 0-flash next open */
  }
}
