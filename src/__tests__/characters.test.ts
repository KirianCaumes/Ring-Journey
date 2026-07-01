import {
  CHARACTER_ORDER,
  CHARACTER_UNLOCK_KM,
  isUnlocked,
  unlockLabel,
} from '../data/characters';
import { SPRITES, CHARACTER_NAMES } from '../components/common/characterSprites';
import { CharacterId } from '../storage/types';

describe('character roster integrity', () => {
  it('every character has a sprite, a name, and an unlock threshold', () => {
    for (const id of CHARACTER_ORDER) {
      expect(SPRITES[id]).toBeDefined();
      expect(CHARACTER_NAMES[id]).toBeTruthy();
      expect(Number.isFinite(CHARACTER_UNLOCK_KM[id])).toBe(true);
    }
  });

  it('every sprite is a 12×14 grid whose glyphs all have a legend colour', () => {
    for (const id of CHARACTER_ORDER) {
      const { grid, legend } = SPRITES[id];
      expect(grid).toHaveLength(14);
      for (const row of grid) {
        expect(row).toHaveLength(12);
        for (const ch of row) {
          if (ch === '.') continue;
          expect(legend[ch]).toMatch(/^#[0-9a-f]{3,8}$/i);
        }
      }
    }
  });

  it('lists each character exactly once and matches the name map', () => {
    expect(new Set(CHARACTER_ORDER).size).toBe(CHARACTER_ORDER.length);
    expect(CHARACTER_ORDER).toHaveLength(Object.keys(CHARACTER_NAMES).length);
  });
});

describe('isUnlocked / unlockLabel', () => {
  it('lets the hobbits set out from the start', () => {
    for (const id of ['frodo', 'sam', 'merry', 'pippin'] as CharacterId[]) {
      expect(isUnlocked(id, 0)).toBe(true);
      expect(unlockLabel(id)).toBe('');
    }
  });

  it('unlocks the rest of the Fellowship at Rivendell (737 km)', () => {
    for (const id of ['aragorn', 'legolas', 'gimli', 'boromir', 'gandalf'] as CharacterId[]) {
      expect(isUnlocked(id, 736)).toBe(false);
      expect(isUnlocked(id, 737)).toBe(true);
      expect(unlockLabel(id)).toBe('Unlocks at Rivendell');
    }
  });

  it('unlocks Gollum in the Emyn Muil', () => {
    expect(isUnlocked('gollum', 1000)).toBe(false);
    expect(isUnlocked('gollum', 3000)).toBe(true);
    expect(unlockLabel('gollum')).toBe('Unlocks at Emyn Muil');
  });
});
