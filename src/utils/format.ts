import { DistanceUnit } from '../storage/types';
import { Milepost } from '../data/mileposts';

const KM_PER_MILE = 1.60934;

export function toUnit(km: number, unit: DistanceUnit): number {
  return unit === 'mi' ? km / KM_PER_MILE : km;
}

/** e.g. "1,204 km" / "748 mi" */
export function formatDistance(km: number, unit: DistanceUnit): string {
  const value = toUnit(km, unit);
  const rounded = Math.round(value);
  return `${rounded.toLocaleString('en-US')} ${unit}`;
}

export function formatPercent(fraction: number): string {
  return `${Math.round(fraction * 100)}%`;
}

/** Short place name for the header, trimmed from a milepost description. */
export function shortName(m: Milepost | null): string {
  if (!m) return '';
  const first = m.description.split(/[;—,(]/)[0].trim();
  return first.length > 40 ? `${first.slice(0, 38)}…` : first;
}

/** Human "where am I" line for the journey header. */
export function locationLine(
  lastPassed: Milepost | null,
  next: Milepost | null,
  isComplete: boolean,
): string {
  if (isComplete) return 'The Ring is destroyed';
  if (!lastPassed) return 'The road awaits';
  if (!next) return shortName(lastPassed);
  return `Near ${shortName(lastPassed)}`;
}
