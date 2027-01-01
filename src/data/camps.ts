import type { Planet } from './types';

/**
 * The places where Lima really lived. On every planet she had a small camp: a rug, a kettle,
 * and two cushions. Nobody has ever sat on the second one.
 *
 * At every camp she forgot something. Whoever picks it up can give it back at the very end.
 *
 * All of it is imagined. In Reality View, only lines are left of it.
 */

/** What she forgot. Every one of them has its own picture in art/camp/keepsakes.ts. */
export type KeepsakeId =
  | 'sunglasses'
  | 'lunch-box'
  | 'sock'
  | 'hat'
  | 'drawing'
  | 'mitt'
  | 'little-bell'
  | 'ear-warmers'
  | 'tea';

export interface Keepsake {
  id: KeepsakeId;
  /** The way Lima calls it: "My hat!" */
  name: string;
  /** What you think when you pick it up. A feeling or a guess, and never a fact. */
  thought: string;
}

export interface Camp {
  planetId: Planet['id'];
  /** The middle of the rug. It lies on flat ground. */
  x: number;
  /** There is probably no air here, so nothing has blown her footprints away. */
  hasPrints?: true;
  keepsake: Keepsake;
}

/** In the order of her journey. */
export const CAMPS: readonly Camp[] = [
  {
    planetId: 'trappist-1e',
    x: 3216,
    keepsake: { id: 'sunglasses', name: 'sunglasses', thought: 'Her sunglasses. For a sun that never goes down.' },
  },
  {
    planetId: 'trappist-1h',
    x: 470,
    hasPrints: true,
    // The turtle sat on it. Lima tells that later.
    keepsake: { id: 'lunch-box', name: 'lunch box', thought: 'Her lunch box. Why is it so flat?' },
  },
  {
    planetId: 'trappist-1g',
    x: 5020,
    keepsake: { id: 'sock', name: 'sock', thought: 'One sock. I think the wind has the other one.' },
  },
  {
    planetId: 'trappist-1f',
    x: 986,
    // She flew here to look for it in the sea.
    keepsake: { id: 'hat', name: 'hat', thought: 'Her hat! It lay right behind her the whole time.' },
  },
  {
    planetId: 'trappist-1b',
    x: 2616,
    hasPrints: true,
    keepsake: { id: 'drawing', name: 'drawing', thought: 'She drew the giants. One of them is waving.' },
  },
  {
    planetId: '55-cancri-e',
    x: 2117,
    // The worm got very angry. She tells that later, too.
    keepsake: { id: 'mitt', name: 'oven mitt', thought: 'An oven mitt. Something took a bite out of it.' },
  },
  {
    planetId: 'lhs-1140-b',
    x: 1304,
    keepsake: { id: 'little-bell', name: 'little bell', thought: 'One bell too many. Or she kept it for a friend.' },
  },
  {
    planetId: 'lp-791-18-d',
    x: 1320,
    keepsake: { id: 'ear-warmers', name: 'ear warmers', thought: 'Ear warmers. I would need them next to that big ear, too.' },
  },
  {
    planetId: 'hd-189733-b',
    x: 960,
    keepsake: { id: 'tea', name: 'tea', thought: 'Her tea! She left without it. I will bring it to her.' },
  },
];

/** What somebody thinks who sits down at one of her camps for the very first time. */
export const FIRST_TEA = 'Two cushions. Who was she waiting for?';

/** And what they think if they have found Lima before they ever sat here. */
export const FIRST_TEA_LATE = 'Two cushions. Now I know who they are for.';

export const campOf = (planetId: string): Camp | undefined => CAMPS.find((camp) => camp.planetId === planetId);

/** How the save file remembers that somebody has sat here. From then on, the lamp stays on. */
export const teaId = (planetId: string): string => `${planetId}/tea`;
/** And that they took along what she forgot. */
export const keepsakeId = (planetId: string): string => `${planetId}/keepsake`;

/** Whoever has found her hat can give it back, and then she never takes it off again. */
export const HAT_ID = keepsakeId('trappist-1f');

/** What somebody has picked up so far, in the order of her journey. */
export const keepsakesIn = (steps: ReadonlySet<string>): Keepsake[] =>
  CAMPS.filter(({ planetId }) => steps.has(keepsakeId(planetId))).map(({ keepsake }) => keepsake);
