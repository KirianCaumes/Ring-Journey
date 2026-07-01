/**
 * Character roster + unlock rules. Pure data/logic (no React), so it's easily
 * unit-tested and shared by the settings picker and the timeline marker.
 *
 * Unlocks are keyed off the played walked distance: the hobbits set out from Bag
 * End, the rest of the Fellowship joins at Rivendell (the Council of Elrond), and
 * Gollum begins trailing the travellers in the Emyn Muil.
 */
import { CharacterId } from '../storage/types';
import { MILEPOSTS, STAGES } from './mileposts';

/** absKm of the first milepost whose description mentions `needle`. */
const landmarkKm = (needle: string, fallback: number): number => {
  const hit = MILEPOSTS.find(m =>
    m.description.toLowerCase().includes(needle.toLowerCase()),
  );
  return hit ? hit.absKm : fallback;
};

/** Rivendell is the start of stage 2 (the Fellowship forms there). */
const RIVENDELL_KM = STAGES[1]?.offsetKm ?? 737;
/** Where Frodo & Sam get lost in the hills and Gollum starts to follow. */
const EMYN_MUIL_KM = landmarkKm('Emyn Muil', 1887.7);

/** Distance (km) at which each character becomes selectable. 0 = from the start. */
export const CHARACTER_UNLOCK_KM: Record<CharacterId, number> = {
  frodo: 0,
  sam: 0,
  merry: 0,
  pippin: 0,
  gandalf: RIVENDELL_KM,
  aragorn: RIVENDELL_KM,
  boromir: RIVENDELL_KM,
  legolas: RIVENDELL_KM,
  gimli: RIVENDELL_KM,
  gollum: EMYN_MUIL_KM,
};

/** The order characters appear in the settings picker. */
export const CHARACTER_ORDER: CharacterId[] = [
  'frodo',
  'sam',
  'merry',
  'pippin',
  'gandalf',
  'aragorn',
  'boromir',
  'legolas',
  'gimli',
  'gollum',
];

export function isUnlocked(id: CharacterId, walkedKm: number): boolean {
  return walkedKm >= CHARACTER_UNLOCK_KM[id];
}

const UNLOCK_PLACE: Partial<Record<CharacterId, string>> = {
  gandalf: 'Rivendell',
  aragorn: 'Rivendell',
  boromir: 'Rivendell',
  legolas: 'Rivendell',
  gimli: 'Rivendell',
  gollum: 'Emyn Muil',
};

/** Caption for a locked tile, e.g. "Unlocks at Rivendell" (empty if always free). */
export function unlockLabel(id: CharacterId): string {
  const place = UNLOCK_PLACE[id];
  return place ? `Unlocks at ${place}` : '';
}
