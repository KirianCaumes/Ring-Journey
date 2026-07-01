/**
 * Pure progress engine: maps a distance-walked (km) onto the Ring's route.
 *
 * No React, no Health Connect, no storage — just data in, data out. This is the
 * heart of the app and is fully unit-tested.
 */
import {
  MILEPOSTS,
  STAGES,
  TOTAL_KM,
  Milepost,
  Stage,
} from '../data/mileposts';

export interface ProgressResult {
  totalKm: number;
  walkedKm: number; // clamped to [0, totalKm]
  overallPct: number; // 0..1
  isComplete: boolean; // reached Mount Doom
  isOvershoot: boolean; // raw input exceeded the route length
  currentStage: Stage;
  stageProgressKm: number; // km into the current stage
  stagePct: number; // 0..1 within the current stage
  lastPassed: Milepost | null; // greatest absKm <= walkedKm
  next: Milepost | null; // smallest absKm > walkedKm (null when complete)
  distanceToNextKm: number | null;
  segmentPct: number; // 0..1 between lastPassed and next (marker placement)
}

const clamp = (n: number, lo: number, hi: number): number =>
  Math.min(Math.max(n, lo), hi);

/** The active stage: the last stage whose span has begun at this distance. */
export function findCurrentStage(absKm: number, stages: Stage[] = STAGES): Stage {
  let current = stages[0];
  for (const s of stages) {
    if (absKm >= s.offsetKm) current = s;
  }
  return current;
}

/** First index whose absKm is strictly greater than `km` (upper bound). */
function upperBound(km: number, mileposts: Milepost[]): number {
  let lo = 0;
  let hi = mileposts.length;
  while (lo < hi) {
    // eslint-disable-next-line no-bitwise
    const mid = (lo + hi) >>> 1;
    if (mileposts[mid].absKm <= km) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

export function computeProgress(
  walkedKmRaw: number,
  mileposts: Milepost[] = MILEPOSTS,
  stages: Stage[] = STAGES,
  totalKm: number = TOTAL_KM,
): ProgressResult {
  // NaN means "no reading" -> 0; ±Infinity is left to clamp (so +Inf -> done).
  const safeRaw = Number.isNaN(walkedKmRaw) ? 0 : walkedKmRaw;
  const walkedKm = clamp(safeRaw, 0, totalKm);
  const isOvershoot = safeRaw > totalKm;
  const isComplete = walkedKm >= totalKm;

  const currentStage = findCurrentStage(walkedKm, stages);
  const stageProgressKm = clamp(
    walkedKm - currentStage.offsetKm,
    0,
    currentStage.lengthKm,
  );
  const stagePct =
    currentStage.lengthKm > 0 ? stageProgressKm / currentStage.lengthKm : 0;

  const ub = upperBound(walkedKm, mileposts);
  const lastPassed = ub > 0 ? mileposts[ub - 1] : mileposts[0] ?? null;
  const next = ub < mileposts.length ? mileposts[ub] : null;

  const distanceToNextKm = next ? round1(next.absKm - walkedKm) : null;

  let segmentPct = 1;
  if (next && lastPassed) {
    const span = next.absKm - lastPassed.absKm;
    segmentPct = span > 0 ? clamp((walkedKm - lastPassed.absKm) / span, 0, 1) : 1;
  }

  return {
    totalKm,
    walkedKm,
    overallPct: totalKm > 0 ? walkedKm / totalKm : 0,
    isComplete,
    isOvershoot,
    currentStage,
    stageProgressKm,
    stagePct,
    lastPassed,
    next,
    distanceToNextKm,
    segmentPct,
  };
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
