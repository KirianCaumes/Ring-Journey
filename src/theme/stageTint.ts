/**
 * Stage-tinted theming. Pure: takes a base palette and returns a copy with only
 * the accent family shifted to match the current stage's mood — greener in the
 * Shire, stone-blue in the Misty Mountains, golden in Lothlórien/the Anduin, and
 * ashen ember in Mordor. Every other semantic key passes through untouched, so
 * the shift is subtle and components stay theme-agnostic.
 */
import { Palette } from './palette';

type Scheme = 'light' | 'dark';

/** Only the accent-related keys change per stage. */
type AccentSet = Pick<Palette, 'accent' | 'accentSoft' | 'accentDeep' | 'marker'>;

const STAGE_ACCENTS: Record<Scheme, Record<number, AccentSet>> = {
  light: {
    // 1 — Bag End → Rivendell (the Shire): the base forest green.
    1: { accent: '#2f6b4f', accentSoft: '#4f8a6b', accentDeep: '#24503c', marker: '#2f6b4f' },
    // 2 — Rivendell → Lothlórien (Misty Mountains): cool stone blue-grey.
    2: { accent: '#4a6274', accentSoft: '#6b8296', accentDeep: '#39505f', marker: '#4a6274' },
    // 3 — Lothlórien → Rauros (mallorn gold on the Anduin): golden green.
    3: { accent: '#6f7d33', accentSoft: '#8f9d53', accentDeep: '#556226', marker: '#6f7d33' },
    // 4 — Rauros → Mount Doom (Mordor): ashen ember red.
    4: { accent: '#9a4a34', accentSoft: '#b76a52', accentDeep: '#78371f', marker: '#9a4a34' },
  },
  dark: {
    1: { accent: '#4f8a6b', accentSoft: '#6fae8b', accentDeep: '#3c6b54', marker: '#6fae8b' },
    2: { accent: '#6b8296', accentSoft: '#8aa1b3', accentDeep: '#536778', marker: '#8aa1b3' },
    3: { accent: '#9aa85f', accentSoft: '#b6c281', accentDeep: '#77854a', marker: '#b6c281' },
    4: { accent: '#b5674f', accentSoft: '#cf8770', accentDeep: '#8a4a34', marker: '#cf8770' },
  },
};

/** Return `base` with the accent family tinted for the given stage (1–4). */
export function stageTint(base: Palette, scheme: Scheme, stage: number): Palette {
  const clamped = stage < 1 ? 1 : stage > 4 ? 4 : stage;
  return { ...base, ...STAGE_ACCENTS[scheme][clamped] };
}
