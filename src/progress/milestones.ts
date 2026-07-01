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
