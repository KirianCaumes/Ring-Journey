/**
 * Pixel-art avatar data — pure data (no React/SVG), so it can be validated in
 * unit tests without pulling in the native SVG module. Each sprite is a 12×14
 * grid of single-char cells; '.' is transparent and every other char maps to a
 * hex colour via `legend`. Rendered by CharacterSprite.tsx.
 */
import { CharacterId } from '../../storage/types';

export const COLS = 12;
export const ROWS = 14;

// Smooth-haired hobbit silhouette (Frodo & Sam differ only by colour).
const HOBBIT: string[] = [
  '............',
  '...hhhhhh...',
  '..hhhhhhhh..',
  '..hkkkkkkh..',
  '..hkkkkkkh..',
  '..kekkkkek..',
  '..kkkkkkkk..',
  '...kkkkkk...',
  '....cccc....',
  '...cccccc...',
  '..cccccccc..',
  '..cccccccc..',
  '..cccccccc..',
  '..kk....kk..',
];

// Curly-haired hobbit silhouette (Merry & Pippin) — bushier, wider hair that
// frames the face, so they don't read as Frodo/Sam clones.
const HOBBIT_CURLY: string[] = [
  '..h.hhhh.h..',
  '..hhhhhhhh..',
  '.hhhhhhhhhh.',
  '.hhkkkkkkhh.',
  '..hkkkkkkh..',
  '..kekkkkek..',
  '..kkkkkkkk..',
  '...kkkkkk...',
  '....cccc....',
  '...cccccc...',
  '..cccccccc..',
  '..cccccccc..',
  '..cccccccc..',
  '..kk....kk..',
];

const GANDALF: string[] = [
  '.....tt.....',
  '....tttt....',
  '...tttttt..s',
  '..tttttttt.s',
  '...kkkkkk..s',
  '...kekkek..s',
  '...kbbbbk..s',
  '..bbbbbbbb.s',
  '..tbbbbbbt.s',
  '..tttttttt.s',
  '..tttttttt.s',
  '..tttttttt.s',
  '..tttttttt.s',
  '..tt....tt..',
];

const GOLLUM: string[] = [
  '............',
  '...gggggg...',
  '..gggggggg..',
  '..gwwggwwg..',
  '..gwpggpwg..',
  '..gggggggg..',
  '...gggggg...',
  '....gggg....',
  '...gggggg...',
  '...gg..gg...',
  '....gggg....',
  '....llll....',
  '...gg..gg...',
  '..gg....gg..',
];

// Ranger of the North: dark hair, stubbled jaw, weathered green cloak.
const ARAGORN: string[] = [
  '...aaaaaa...',
  '..aaaaaaaa..',
  '..akkkkkka..',
  '..akekkeka..',
  '..akkkkkka..',
  '..assssssa..',
  '...ssssss...',
  '...cccccc...',
  '..cccccccc..',
  '..cccccccc..',
  '..cccccccc..',
  '..cccccccc..',
  '..cccccccc..',
  '..cc....cc..',
];

// Man of Gondor: fur-collared mantle over a steel-blue tunic (white tree emblem).
const BOROMIR: string[] = [
  '...bbbbbb...',
  '..bbbbbbbb..',
  '..bkkkkkkb..',
  '..bkekkekb..',
  '..bkkkkkkb..',
  '..bssssssb..',
  '..ffffffff..',
  '..cccccccc..',
  '..cccwcccc..',
  '..cccccccc..',
  '..cccccccc..',
  '..cccccccc..',
  '..cccccccc..',
  '..cc....cc..',
];

// Elf of the Woodland Realm: long fair hair and a bow held at his side.
const LEGOLAS: string[] = [
  '...nnnnnn...',
  '..nnnnnnnn..',
  'w.nkkkkkkn..',
  'w.nkekkekn..',
  'w.nkkkkkkn..',
  'w.nkkkkkkn..',
  'w..cccccc...',
  'w.cccccccc..',
  'w.cccccccc..',
  'w.cccccccc..',
  'w.cccccccc..',
  'w.cccccccc..',
  '..cccccccc..',
  '..cc....cc..',
];

// Dwarf of Erebor: bronze helm and a great forked beard.
const GIMLI: string[] = [
  '..mmmmmmmm..',
  '.mmmmmmmmmm.',
  '..kkkkkkkk..',
  '..kekkkkek..',
  '..kkkkkkkk..',
  '..rrrrrrrr..',
  '..rrrrrrrr..',
  '..rrrrrrrr..',
  '...rrrrrr...',
  '..cccccccc..',
  '..cccccccc..',
  '..cccccccc..',
  '..cccccccc..',
  '..cc....cc..',
];

export interface Sprite {
  grid: string[];
  legend: Record<string, string>;
}

export const SPRITES: Record<CharacterId, Sprite> = {
  frodo: {
    grid: HOBBIT,
    legend: { h: '#5b3a1e', k: '#e6c19c', e: '#241a10', c: '#3f6b4f' },
  },
  sam: {
    grid: HOBBIT,
    legend: { h: '#b5732e', k: '#e6c19c', e: '#241a10', c: '#6b4a2e' },
  },
  merry: {
    grid: HOBBIT_CURLY,
    legend: { h: '#7a5a34', k: '#e6c19c', e: '#241a10', c: '#3a5a7a' },
  },
  pippin: {
    grid: HOBBIT_CURLY,
    legend: { h: '#c19a52', k: '#e6c19c', e: '#241a10', c: '#8a3f2e' },
  },
  gandalf: {
    grid: GANDALF,
    legend: { t: '#8a8f96', b: '#eef1f0', k: '#e6c19c', e: '#241a10', s: '#7a4a22' },
  },
  aragorn: {
    grid: ARAGORN,
    legend: { a: '#2e2418', k: '#e6c19c', e: '#241a10', s: '#5b4632', c: '#3b4a35' },
  },
  boromir: {
    grid: BOROMIR,
    legend: {
      b: '#6b4a2a',
      k: '#e6c19c',
      e: '#241a10',
      s: '#4a3826',
      f: '#c9c3b4',
      c: '#3b5566',
      w: '#e8e6df',
    },
  },
  legolas: {
    grid: LEGOLAS,
    legend: { n: '#d9c07a', k: '#e6c19c', e: '#241a10', c: '#4a5e4a', w: '#6b4a2a' },
  },
  gimli: {
    grid: GIMLI,
    legend: { m: '#9a7b3f', k: '#e6c19c', e: '#241a10', r: '#b5451f', c: '#5a4632' },
  },
  gollum: {
    grid: GOLLUM,
    legend: { g: '#c7cdc4', w: '#f0f4ef', p: '#2a3b30', l: '#7d7a6e' },
  },
};

export const CHARACTER_NAMES: Record<CharacterId, string> = {
  frodo: 'Frodo',
  sam: 'Sam',
  merry: 'Merry',
  pippin: 'Pippin',
  gandalf: 'Gandalf',
  aragorn: 'Aragorn',
  boromir: 'Boromir',
  legolas: 'Legolas',
  gimli: 'Gimli',
  gollum: 'Gollum',
};
