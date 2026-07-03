/**
 * Pure assembly of the text shown on the shareable progress card. Date is passed
 * in (not read from the clock) so the function stays deterministic and testable.
 */
import { ProgressResult } from '../../progress/progressEngine';
import { DistanceUnit } from '../../storage/types';
import { formatDistance, formatPercent, locationLine } from '../../utils/format';

export interface ShareSummary {
  title: string;
  stageName: string;
  distanceLabel: string; // walked, precise — e.g. "1,900.42 km"
  totalLabel: string; // e.g. "2,846 km"
  pctLabel: string; // e.g. "67%"
  nearLabel: string; // e.g. "Near Lothlórien"
  dateLabel: string;
}

export function buildShareSummary(
  progress: ProgressResult,
  unit: DistanceUnit,
  dateISO: string,
): ShareSummary {
  return {
    title: 'Ring Journey',
    stageName: progress.currentStage.name,
    distanceLabel: formatDistance(progress.walkedKm, unit, 2),
    totalLabel: formatDistance(progress.totalKm, unit),
    pctLabel: formatPercent(progress.overallPct),
    nearLabel: locationLine(progress.lastPassed, progress.next, progress.isComplete),
    dateLabel: new Date(dateISO).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
  };
}
