/**
 * Typed access to the pre-built journey dataset.
 *
 * The JSON is generated from Ring_Journey_Detailed_Mileposts_KM.md by
 * `npm run build:data` (scripts/buildMileposts.js) and committed. Never parse
 * the markdown at runtime. Invariants are guarded by mileposts.integrity.test.
 */
import {
  TOTAL_KM as RAW_TOTAL_KM,
  STAGES as RAW_STAGES,
  MILEPOSTS as RAW_MILEPOSTS,
} from './milepostsData';

/** Every line-art glyph the MapIcon catalog can draw. */
export type MapIconName =
  | 'ring'
  | 'tree'
  | 'house'
  | 'tower'
  | 'bridge'
  | 'mountain'
  | 'gate'
  | 'boat'
  | 'pillars'
  | 'marsh'
  | 'eye'
  | 'spider'
  | 'volcano'
  | 'sword';

export interface Milepost {
  id: string;
  stage: number;
  dateLabel: string;
  description: string;
  legKm: number;
  absKm: number; // monotonic non-decreasing, 0 .. TOTAL_KM
  landmark?: boolean;
  icon?: MapIconName;
  approx?: boolean; // distance was given as "~N" in the Atlas
  noAdvance?: boolean; // narrative backtracking (no forward progress)
  interpolated?: boolean; // position derived (Atlas gave no km here)
}

export interface Stage {
  stage: number;
  name: string;
  offsetKm: number;
  lengthKm: number;
  endKm: number;
}

export const STAGES: Stage[] = RAW_STAGES as Stage[];
export const MILEPOSTS: Milepost[] = RAW_MILEPOSTS as unknown as Milepost[];
export const TOTAL_KM: number = RAW_TOTAL_KM;

/** First and last points, handy for clamping / "complete" checks. */
export const START_MILEPOST = MILEPOSTS[0];
export const END_MILEPOST = MILEPOSTS[MILEPOSTS.length - 1];

/** The signature line-art emblem for each stage (headers + share card). */
export const STAGE_EMBLEM: Record<number, MapIconName> = {
  1: 'ring',
  2: 'mountain',
  3: 'boat',
  4: 'volcano',
};
