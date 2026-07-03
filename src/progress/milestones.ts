/**
 * Milestone crossing detection. Pure: no React, no I/O.
 *
 * Given the previous and current *played* walked distance (the engine's
 * `walkedKm`, which already excludes paused gaps), returns the named landmarks
 * whose absKm falls in the half-open interval (prevKm, newKm] — i.e. the ones
 * just crossed. Each is used to fire a milestone notification exactly once.
 */
import { MILEPOSTS, Milepost } from '../data/mileposts';

export function landmarksBetween(
  prevKm: number,
  newKm: number,
  mileposts: Milepost[] = MILEPOSTS,
): Milepost[] {
  // Only advancing distance can cross a landmark; guards NaN / pauses / rewinds.
  if (!(newKm > prevKm)) return [];
  return mileposts.filter(
    m => m.landmark === true && m.absKm > prevKm && m.absKm <= newKm,
  );
}

export interface MilestonePlan {
  /** The watermark to persist (advances only past crossed landmarks). */
  watermark: number;
  /** Landmarks just crossed — the ones to notify. Empty when seeding or none crossed. */
  crossed: Milepost[];
  /** True when this call initialised a missing watermark (no notifications). */
  seeded: boolean;
}

/**
 * Pure decision shared by the foreground hook and the background task: given the
 * current played distance and the persisted watermark, decide which landmarks to
 * announce and where the watermark should move. Mirrors the seed-then-advance
 * rule in `useMilestoneNotifications`.
 */
export function planMilestones(
  walkedKm: number,
  watermarkKm: number | undefined,
): MilestonePlan {
  if (watermarkKm === undefined) {
    return { watermark: walkedKm, crossed: [], seeded: true };
  }
  const crossed = landmarksBetween(watermarkKm, walkedKm);
  // Advance only when a landmark was actually crossed (matches the hook).
  return { watermark: crossed.length ? walkedKm : watermarkKm, crossed, seeded: false };
}
