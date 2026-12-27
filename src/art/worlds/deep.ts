import { Agate, type AgateLook } from '../agate';
import { Aurora } from '../aurora';
import { alongColors, type Rgb } from '../color';
import { Foreground } from '../foreground';
import { DEPTH, type ArtKit, type Living, type Moment, type WorldArt } from '../kit';
import { addLand, addLedges, addStone } from '../land';
import { Motes, type MotesLook } from '../motes';
import { Puffs } from '../puffs';
import { Random } from '../random';
import { addRidge, type RidgeLook } from '../ridges';
import { SingingStones, stonesOn } from '../singingStones';
import { addSky, type SkyPlan } from '../skyArt';
import { boulder, scatterStones, standingStone } from '../stones';
import { SeaPlants } from '../water/seaPlants';
import { Water, type WaterLook } from '../water/water';
import { Veils } from '../weather';

/**
 * TRAPPIST-1 f: a bright, soft world of ice, and a dark one below it. Down
 * there, every light is one that somebody or something has brought along.
 */

/** The star is on the right here. */
const LIGHT: AgateLook['light'] = { color: '#ffc2a8', x: 0.8, y: -0.55, strength: 0.5 };

const SEA = 830;
/** What the water leaves of all colors, from its surface to the deepest spot. */
const UNDER_WATER: readonly Rgb[] = [[1, 1, 1], [0.5, 0.74, 0.8], [0.3, 0.52, 0.66], [0.24, 0.38, 0.56], [0.2, 0.3, 0.5]];
const DEEPEST = 1000;
const NORMAL: Rgb = [1, 1, 1];

/** Alongside the colors, alongColors() thinks in 0 to 255. */
const TINTS = Array.from({ length: 101 }, (_, i): Rgb => {
  const [red, green, blue] = alongColors(UNDER_WATER.map(([r, g, b]): Rgb => [r * 255, g * 255, b * 255]), i / 100);
  return [red / 255, green / 255, blue / 255];
});
const inWater = (_x: number, y: number): Rgb =>
  y <= SEA ? NORMAL : TINTS[Math.min(100, Math.round(((y - SEA) / DEEPEST) * 100))];

const GROUND: AgateLook = {
  seed: 'hidden ocean',
  layers: [
    '#d9f1ec', '#aedbdc', '#f0fbf8', '#b7cdea', '#cfc4ec', '#9ccbd8', '#e6f6f2', '#a7b8e2',
    '#c4e6e2', '#8fb4d6',
  ],
  thickness: [4, 32],
  seam: '#ffffff',
  seamGlow: 0.12,
  crust: '#fbfffe',
  crustDepth: 11,
  rim: 6,
  crumble: 3,
  deep: '#3d6796',
  deepAt: 620,
  waves: { height: 44, width: 560 },
  eyes: { every: 640, radius: 82, rings: 170 },
  light: LIGHT,
  tint: inWater,
};

/** Clear, old ice: calmer than the ground, with a little violet. */
const ICE: AgateLook = {
  ...GROUND,
  seed: 'ocean lid',
  layers: ['#e3f6f3', '#b9dfe4', '#cdd2f0', '#a4cfe0', '#f3fcfa', '#b4c0e8', '#93c0da'],
  thickness: [3, 20],
  crustDepth: 10,
  crumble: 2,
  deep: '#4d86b0',
  deepAt: 300,
  waves: { height: 26, width: 420 },
  eyes: { every: 520, radius: 44, rings: 90 },
};

/** The rock of the deep is darker, or it would look like more ice. */
const ROCK: AgateLook = {
  ...ICE,
  seed: 'ocean rock',
  layers: ['#6f86b8', '#9db4d6', '#5a6aa4', '#c0cfe8', '#7b78b8', '#84a6c6'],
  thickness: [3, 15],
  crust: '#c9e4ea',
  crustDepth: 6,
  deep: '#2d3f74',
  eyes: undefined,
};

const LUMPS: AgateLook = { ...ICE, seed: 'ocean lumps', thickness: [2, 7], crustDepth: 4, rim: 3, eyes: undefined };

const HILLS: AgateLook = { ...GROUND, crustDepth: 7, crumble: 0, eyes: undefined, tint: undefined };

const RIDGES: readonly RidgeLook[] = [
  {
    closeness: 0.08,
    line: 420,
    height: 66,
    hillWidth: 620,
    steps: 0.1,
    stone: {
      ...HILLS,
      seed: 'far ice hills',
      layers: ['#c3bfe0', '#d3cbe6', '#b5b6da'],
      thickness: [6, 24],
      seam: '#efe6f4',
      crust: '#f1e4ee',
      deep: '#b3b2da',
      deepAt: 170,
      waves: { height: 18, width: 380 },
      light: { ...LIGHT, strength: 0.3 },
    },
    wire: { strength: 0.38, spacing: 74 },
  },
  {
    closeness: 0.22,
    line: 455,
    height: 92,
    hillWidth: 460,
    steps: 0.75,
    stone: {
      ...HILLS,
      seed: 'middle ice hills',
      layers: ['#a3bfe0', '#b9d2e8', '#94acd6', '#c7dcec'],
      thickness: [6, 24],
      seam: '#e4f2f8',
      crust: '#eef6fb',
      deep: '#8fa9d4',
      deepAt: 210,
      waves: { height: 26, width: 380 },
      light: { ...LIGHT, strength: 0.38 },
    },
    wire: { strength: 0.55, spacing: 70 },
  },
  {
    closeness: 0.42,
    line: 500,
    height: 68,
    hillWidth: 400,
    steps: 0.5,
    stone: {
      ...HILLS,
      seed: 'near ice hills',
      layers: ['#8fc3cf', '#a9d8da', '#7aaecb', '#bfe4e2'],
      thickness: [5, 26],
      seam: '#e9fbf8',
      crust: '#f3fdfb',
      deep: '#6f9fc4',
      deepAt: 240,
      waves: { height: 30, width: 400 },
      light: { ...LIGHT, strength: 0.44 },
    },
    wire: { strength: 0.75, spacing: 66 },
  },
];

/** Far away on the ground of the ocean, hardly more than shadows. */
const DEEP_RIDGES: readonly RidgeLook[] = [
  {
    closeness: 0.12,
    line: 400,
    height: 170,
    hillWidth: 420,
    steps: 0.3,
    seenFrom: 1320,
    stone: {
      ...HILLS,
      seed: 'far sea hills',
      layers: ['#2b5c8c', '#316796', '#265281'],
      thickness: [8, 26],
      seam: '#3f7ba6',
      crust: '#3f7ba6',
      deep: '#234d7c',
      deepAt: 200,
      waves: { height: 22, width: 360 },
      light: { ...LIGHT, strength: 0.06 },
    },
    wire: { strength: 0.3, spacing: 74 },
  },
  {
    closeness: 0.36,
    line: 470,
    height: 150,
    hillWidth: 340,
    steps: 0.5,
    seenFrom: 1320,
    stone: {
      ...HILLS,
      seed: 'near sea hills',
      layers: ['#1d3f6c', '#234a79', '#193660'],
      thickness: [6, 24],
      seam: '#2f6290',
      crust: '#2f6290',
      deep: '#173259',
      deepAt: 240,
      waves: { height: 26, width: 340 },
      light: { ...LIGHT, strength: 0.06 },
    },
    wire: { strength: 0.45, spacing: 68 },
  },
];

const SKY: SkyPlan = {
  width: 1500,
  height: 900,
  star: { x: 1130, y: 330, radius: 62 },
  look: {
    seed: 'hidden ocean',
    colors: ['#ffe3c8', '#f9cdba', '#eab9c2', '#d0abd0', '#aea0d4', '#8d94cf', '#7088c4', '#5b7ab4', '#4a6ba4'],
    reach: 1080,
    flatten: 1.5,
    rings: { width: 64, strength: 0.05 },
    wobble: 110,
  },
  heightAt: ({ along, scrollY }) => -110 - along * 20 + Math.max(-60, Math.min(60, (SEA - 500 - scrollY) * 0.05)),
};

const WATER: WaterLook = {
  seed: 'hidden ocean',
  colors: ['#8fe0dc', '#5dbccb', '#3f97b8', '#2f76a2', '#245a8a', '#1b4271', '#142f58', '#0e2142', '#0a1833'],
  veil: ['#8df0e4', '#12346a'],
  beams: { color: 0xd9fff4, strength: 0.5 },
  night: { color: '#04091f', from: 150, to: 780, strength: 0.86 },
  crest: '#f4fffd',
  body: '#8fe6e0',
  ice: ICE,
  rock: ROCK,
  air: 0x9ff4ff,
};

const SNOW: MotesLook = {
  count: 60,
  color: '#ffffff',
  size: [1.5, 5],
  opacity: [0.2, 0.8],
  drift: { x: -7, y: 17 },
  gustSpeed: 130,
  sway: 16,
  shines: false,
  within: { top: -2000, bottom: SEA + 10 },
};

/** Tiny things float in every ocean. Here they make it easier to see how fast you swim. */
const SPECKS: MotesLook = {
  count: 70,
  color: '#c8f6ff',
  size: [1.2, 3.6],
  opacity: [0.12, 0.5],
  drift: { x: 5, y: 7 },
  gustSpeed: 0,
  sway: 20,
  shines: false,
  within: { top: SEA, bottom: 4000 },
};

export function createDeep(kit: ArtKit): WorldArt {
  const sky = addSky(kit, SKY);
  const parts: Living[] = [sky];
  for (const row of [RIDGES, DEEP_RIDGES]) row.forEach((ridge, order) => addRidge(kit, ridge, order));
  const ice = new Agate(ICE);
  addLandmarks(kit, ice);
  const stones = new SingingStones(
    kit,
    { ...ROCK, tint: undefined, layers: ['#6fa9c4', '#9fd3da', '#5a86b6', '#c5ece8', '#8a86c8', '#4d74a4'] },
    { seam: '#b6fff0', body: '#1f7f96' },
    new Random('ocean singers'),
    stonesOn(kit),
  );
  const chorus = new Aurora(kit, {
    low: '#a8fff0',
    high: '#ff9ad0',
    curtains: [
      { y: 230, height: 320, strength: 0.6, closeness: 0.03 },
      { y: 330, height: 250, strength: 0.42, closeness: 0.06 },
    ],
  });
  const puffs = new Puffs(kit, { color: '#ffffff', size: 42, seconds: 1, opacity: 0.6 });
  const water = new Water(kit, WATER);
  parts.push(stones, chorus, puffs, water);

  const ground = new Agate(GROUND);
  addLand(kit, ground);
  addLedges(kit, ground);
  scatterStones(kit, new Agate(LUMPS), new Random('ocean lumps'), { count: 70, width: [8, 38], depth: DEPTH.onLand });

  parts.push(
    new SeaPlants(kit, { stalk: '#1c3f6b', lights: ['#7dffe0', '#8ab8ff', '#e39bff'] }, [
      { from: 1440, to: 1760, count: 4, size: 0.5 },
      { from: 2060, to: 2440, count: 5, size: 0.55 },
      { from: 2560, to: 2860, count: 5, size: 0.7 },
      { from: 3240, to: 3330, count: 2, size: 0.7 },
      { from: 3520, to: 4060, count: 7, size: 0.75 },
      { from: 4230, to: 4890, count: 20, size: 0.95 },
      { from: 5000, to: 5270, count: 5, size: 0.6 },
    ]),
    new Motes(kit, SNOW, DEPTH.air),
    new Motes(kit, SPECKS, DEPTH.glowing + 1),
    new Veils(kit, '#ffffff', 0.3),
    new Foreground(kit, { color: '#5d8fb4', isSharp: true }),
  );
  const update = (moment: Moment): void => parts.forEach((part) => part.update(moment));
  return { star: sky.star, update, stones, chorus, puffs, water };
}

/** Tall ice on both sides, among it the two spires that carry the ice tower. */
function addLandmarks(kit: ArtKit, ice: Agate): void {
  const { terrain } = kit;
  const random = new Random('ocean landmarks');
  const place = (x: number, points: (y: number) => ReturnType<typeof boulder>): void =>
    addStone(kit, ice, points(terrain.groundY(x)), DEPTH.behindLand);
  place(300, (y) => standingStone(random, 300, y, 80, 190, 26));
  place(860, (y) => boulder(random, 860, y, 170, 80));
  place(5800, (y) => standingStone(random, 5800, y, 110, 330, 24));
  place(6020, (y) => standingStone(random, 6020, y, 130, 372, -16));
  place(6330, (y) => boulder(random, 6330, y, 190, 110));
}
