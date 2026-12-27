import { Agate, type AgateLook } from '../agate';
import { alongColors, type Rgb } from '../color';
import type { Point } from '../field';
import { Foreground } from '../foreground';
import { DEPTH, type ArtKit, type Living, type Moment, type WorldArt } from '../kit';
import { addLand, addLedges, addStone } from '../land';
import { Motes } from '../motes';
import { Puffs } from '../puffs';
import { Random } from '../random';
import { addRidge, type RidgeLook } from '../ridges';
import { addShelters } from '../shelters';
import { SingingStones, stonesOn } from '../singingStones';
import { addSky, type SkyPlan } from '../skyArt';
import { SkyRings } from '../skyRings';
import { boulder, pillar, scatterStones, standingStone } from '../stones';
import { FloeArt } from '../water/floeArt';
import { SeaPlants } from '../water/seaPlants';
import { Water, type WaterLook } from '../water/water';
import { Veils } from '../weather';

/**
 * LHS 1140 b: a warm, shallow sea with white ice around it, and coral stone in
 * its middle. The star stands high in the sky, right above the ocean.
 */

const LIGHT: AgateLook['light'] = { color: '#ffd9b8', x: 0.35, y: -1, strength: 0.55 };

const SEA = 800;
/** What the water leaves of all colors, from its surface to its ground. */
const UNDER_WATER: readonly Rgb[] = [[1, 1, 1], [0.66, 0.92, 0.94], [0.44, 0.76, 0.84], [0.34, 0.6, 0.76]];
const DEEPEST = 330;
const NORMAL: Rgb = [1, 1, 1];

/** Alongside the colors, alongColors() thinks in 0 to 255. */
const TINTS = Array.from({ length: 101 }, (_, i): Rgb => {
  const [red, green, blue] = alongColors(UNDER_WATER.map(([r, g, b]): Rgb => [r * 255, g * 255, b * 255]), i / 100);
  return [red / 255, green / 255, blue / 255];
});
const inWater = (_x: number, y: number): Rgb =>
  y <= SEA ? NORMAL : TINTS[Math.min(100, Math.round(((y - SEA) / DEEPEST) * 100))];

const GROUND: AgateLook = {
  seed: 'round ocean',
  layers: [
    '#ffe9dc', '#ffb9a4', '#fff6ee', '#f4897c', '#ffd6c4', '#8fd6d2', '#fff1e6', '#ff9f8c',
    '#fbdccb', '#d9697a',
  ],
  thickness: [4, 30],
  seam: '#ffffff',
  seamGlow: 0.1,
  crust: '#ffffff',
  crustDepth: 11,
  rim: 6,
  crumble: 3,
  deep: '#8a4a78',
  deepAt: 520,
  waves: { height: 42, width: 520 },
  eyes: { every: 560, radius: 90, rings: 200 },
  light: LIGHT,
  tint: inWater,
};

/** White ice with turquoise shadows. */
const ICE: AgateLook = {
  ...GROUND,
  seed: 'round ocean ice',
  layers: ['#f4fffd', '#c4eeec', '#e6faf7', '#9adde0', '#ffffff', '#b2e4ea', '#7ccad4'],
  thickness: [3, 14],
  crustDepth: 9,
  crumble: 1,
  deep: '#4fa3ba',
  deepAt: 240,
  waves: { height: 18, width: 300 },
  eyes: undefined,
};

const LUMPS: AgateLook = { ...ICE, seed: 'round ocean lumps', thickness: [2, 7], crustDepth: 4, rim: 3 };

/** Coral that grew tall in the sea, and stayed when the water went down. */
const CORAL: AgateLook = {
  ...GROUND,
  seed: 'coral stems',
  layers: ['#ff9f8c', '#ffd3c2', '#e8707a', '#ffe9dc', '#f58a80', '#c95a78'],
  thickness: [3, 13],
  crustDepth: 5,
  crumble: 0,
  deepAt: 900,
  waves: { height: 18, width: 170 },
  eyes: undefined,
};

/** The dark back wall below a roof. */
const ALCOVES: AgateLook = {
  ...ICE,
  seed: 'round ocean alcoves',
  layers: ['#2f7f96', '#3a8fa3', '#276f88', '#47a0b0'],
  crust: '#2f7f96',
  seam: '#7cc8d2',
  light: { ...LIGHT, strength: 0.15 },
};

const HILLS: AgateLook = { ...GROUND, crustDepth: 7, crumble: 0, eyes: undefined, tint: undefined };

const RIDGES: readonly RidgeLook[] = [
  {
    closeness: 0.08,
    line: 436,
    height: 60,
    hillWidth: 600,
    steps: 0.6,
    stone: {
      ...HILLS,
      seed: 'far edge of the ice',
      layers: ['#cfd8ec', '#dfe6f3', '#c0cbe6'],
      thickness: [6, 24],
      seam: '#f6f3f8',
      crust: '#ffffff',
      deep: '#b4c0e0',
      deepAt: 170,
      waves: { height: 16, width: 380 },
      light: { ...LIGHT, strength: 0.26 },
    },
    wire: { strength: 0.38, spacing: 74 },
  },
  {
    closeness: 0.22,
    line: 474,
    height: 78,
    hillWidth: 470,
    steps: 0.45,
    stone: {
      ...HILLS,
      seed: 'middle ice of the round ocean',
      layers: ['#9fd0da', '#b8e0e2', '#8bc2d2', '#cbeceb'],
      thickness: [6, 24],
      seam: '#ecfbfa',
      crust: '#f6fffe',
      deep: '#84b8d0',
      deepAt: 210,
      waves: { height: 24, width: 380 },
      light: { ...LIGHT, strength: 0.34 },
    },
    wire: { strength: 0.55, spacing: 70 },
  },
  {
    closeness: 0.42,
    line: 520,
    height: 66,
    hillWidth: 380,
    steps: 0.35,
    stone: {
      ...HILLS,
      seed: 'near coral hills',
      layers: ['#e59a98', '#f2bcb0', '#d5828f', '#f8d5c8'],
      thickness: [5, 24],
      seam: '#fff0e8',
      crust: '#fff8f4',
      deep: '#b4708f',
      deepAt: 240,
      waves: { height: 30, width: 380 },
      light: { ...LIGHT, strength: 0.42 },
    },
    wire: { strength: 0.75, spacing: 66 },
  },
];

const SKY: SkyPlan = {
  width: 1440,
  height: 940,
  star: { x: 730, y: 262, radius: 70 },
  look: {
    seed: 'round ocean',
    colors: [
      '#ffd8b0', '#ffc8a6', '#fdb5a2', '#f4a6a6', '#dfa0b4', '#b8a0c4', '#8ea5ca', '#6ba6c4', '#4c97b4',
      '#36809f',
    ],
    reach: 1020,
    // Nearly round rings, like those on a target.
    flatten: 1.12,
    rings: { width: 74, strength: 0.06 },
    wobble: 60,
  },
  heightAt: ({ along, scrollY }) => -96 - along * 16 + Math.max(-44, Math.min(44, (SEA - 520 - scrollY) * 0.06)),
};

const WATER: WaterLook = {
  seed: 'round ocean',
  colors: ['#a8f4e6', '#6fdfda', '#48c4cc', '#33a7bb', '#288aa8', '#226f94', '#1d5880'],
  veil: ['#9ffbe9', '#1f6f92'],
  beams: { color: 0xfff4d8, strength: 0.5 },
  // The ground of this sea is never far away, so it never gets really dark.
  night: { color: '#0b3a56', from: 40, to: 420, strength: 0.5 },
  crest: '#ffffff',
  body: '#8ff0e4',
  ice: ICE,
  rock: CORAL,
  air: 0xb4fff0,
};

export function createFloes(kit: ArtKit): WorldArt {
  const sky = addSky(kit, SKY);
  const parts: Living[] = [sky];
  RIDGES.forEach((ridge, order) => addRidge(kit, ridge, order));
  const ice = new Agate(ICE);
  const coral = new Agate(CORAL);
  addLandmarks(kit, ice, coral);
  const shades = addShelters(kit, { roof: ice, inside: new Agate(ALCOVES) }, LIGHT, new Random('round ocean shelters'));
  const stones = new SingingStones(
    kit,
    { ...CORAL, tint: undefined, layers: ['#2f95a0', '#8fdcd6', '#1f7488', '#ffc4b0', '#4fb8b8', '#ffeee2'] },
    { seam: '#fff0b4', body: '#1f7a8c' },
    new Random('round ocean singers'),
    stonesOn(kit),
  );
  const chorus = new SkyRings(
    kit,
    { colors: [0xffe2a0, 0xff9f8c, 0x8ff6e6], count: 6, reach: 760, seconds: 21 },
    () => sky.star(),
  );
  const puffs = new Puffs(kit, { color: '#ffffff', size: 42, seconds: 1, opacity: 0.6 });
  const water = new Water(kit, WATER);
  const floes = new FloeArt(kit, ICE, { under: '#14587e', outline: '#0f4a6b' });
  parts.push(stones, chorus, puffs, water, floes);

  const ground = new Agate(GROUND);
  addLand(kit, ground);
  addLedges(kit, ground);
  scatterStones(kit, new Agate(LUMPS), new Random('round ocean lumps'), {
    count: 60,
    width: [8, 36],
    depth: DEPTH.onLand,
  });

  parts.push(
    new SeaPlants(kit, { stalk: '#b8506e', lights: ['#ffb08c', '#ffe08a', '#8ffbe2'] }, [
      { from: 1450, to: 2480, count: 15, size: 0.72 },
      { from: 3290, to: 4200, count: 14, size: 0.76 },
      { from: 5560, to: 6000, count: 7, size: 0.7 },
    ]),
    new Motes(
      kit,
      {
        count: 46,
        color: '#ffffff',
        size: [1.4, 4.4],
        opacity: [0.2, 0.75],
        drift: { x: 12, y: -6 },
        gustSpeed: 90,
        sway: 22,
        shines: false,
        within: { top: -2000, bottom: SEA - 4 },
      },
      DEPTH.air,
    ),
    new Veils(kit, '#fff4ec', 0.26),
    new Foreground(kit, { color: '#b0607c', isSharp: false }),
  );
  const update = (moment: Moment): void => parts.forEach((part) => part.update(moment));
  return { star: sky.star, update, stones, chorus, puffs, shades, water, floes };
}

/** Ice on both sides, and coral that carries the balconies of the island. */
function addLandmarks(kit: ArtKit, ice: Agate, coral: Agate): void {
  const { terrain } = kit;
  const random = new Random('round ocean landmarks');
  const place = (stone: Agate, x: number, points: (y: number) => Point[]): void =>
    addStone(kit, stone, points(terrain.groundY(x)), DEPTH.behindLand);

  place(ice, 320, (y) => standingStone(random, 320, y, 96, 230, 20));
  place(ice, 600, (y) => boulder(random, 600, y, 150, 74));
  place(coral, 2722, (y) => pillar(random, 2722, 656, y + 12, 44));
  place(coral, 2850, (y) => pillar(random, 2850, 610, y + 12, 54));
  place(coral, 4660, (y) => tableCoral(4660, y, 170, 128));
  place(coral, 5180, (y) => tableCoral(5180, y, 130, 92));
  place(ice, 6440, (y) => standingStone(random, 6440, y, 112, 248, 16));
  place(ice, 6575, (y) => standingStone(random, 6575, y, 126, 292, -12));
  place(ice, 7010, (y) => boulder(random, 7010, y, 170, 120));
}

/** A coral with a thin stem and a wide, flat top, like a table. x, y is its foot. */
function tableCoral(x: number, y: number, width: number, height: number): Point[] {
  const half = width / 2;
  const at = (share: number, up: number): Point => ({ x: x + half * share, y: y - height * up });
  return [
    { x: x - half * 0.24, y: y + 14 }, at(-0.15, 0.3), at(-0.2, 0.62), at(-0.62, 0.76), at(-0.98, 0.84),
    at(-1, 0.93), at(-0.7, 0.98), at(-0.2, 1), at(0.3, 0.98), at(0.8, 1), at(1, 0.94), at(0.96, 0.85),
    at(0.55, 0.75), at(0.22, 0.6), at(0.14, 0.3), { x: x + half * 0.24, y: y + 14 },
  ];
}
