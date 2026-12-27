import { Agate, type AgateLook } from '../agate';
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
import { boulder, pillar, scatterStones, standingStone } from '../stones';

/**
 * TRAPPIST-1 b: pale and rusty rock below a black sky. There is no air, so
 * nothing gets blurry far away, nothing floats around, and every shadow is
 * nearly black.
 */

/** The star stands high in the sky, a bit to the right. */
const LIGHT: AgateLook['light'] = { color: '#ffa878', x: 0.26, y: -0.97, strength: 0.95 };

const GROUND: AgateLook = {
  seed: 'bare rock',
  layers: [
    '#a8523a', '#e2c9ac', '#6b2f2c', '#c97a52', '#3c2126', '#d9b08c', '#8c3f33', '#f0dcc2', '#562a2c',
  ],
  thickness: [4, 32],
  seam: '#fff2dd',
  seamGlow: 0.05,
  crust: '#f3e3cd',
  crustDepth: 8,
  rim: 7,
  crumble: 5,
  deep: '#1a0b12',
  deepAt: 330,
  waves: { height: 46, width: 330 },
  eyes: { every: 610, radius: 88, rings: 190 },
  light: LIGHT,
};

/** The stone of the roofs. Pale, so that the next one is easy to spot. */
const SLABS: AgateLook = {
  ...GROUND,
  seed: 'bare slabs',
  layers: ['#d8bd9e', '#b98464', '#ecd9bf', '#a4644c', '#e6caa8'],
  thickness: [3, 13],
  crustDepth: 5,
  crumble: 0,
  deep: '#4a2628',
  deepAt: 1100,
  waves: { height: 14, width: 130 },
  eyes: undefined,
};

/** Below a roof, no air spreads any light. It is nearly as dark as the sky. */
const ALCOVES: AgateLook = {
  ...SLABS,
  seed: 'bare alcoves',
  layers: ['#21141f', '#2a1a25', '#1a0f1a', '#30202a'],
  seam: '#4a3440',
  crust: '#21141f',
  crustDepth: 0,
  rim: 0,
  deep: '#140b16',
  deepAt: 200,
  light: { ...LIGHT, strength: 0 },
};

/** Stones that lie around, and the tall ones that sing. */
const ROCKS: AgateLook = {
  ...GROUND,
  seed: 'bare stones',
  thickness: [3, 15],
  crustDepth: 4,
  crumble: 0,
  deepAt: 900,
  waves: { height: 18, width: 150 },
  eyes: undefined,
};

const PEBBLES: AgateLook = { ...ROCKS, seed: 'bare pebbles', thickness: [2, 7], crustDepth: 3, rim: 3 };

const HILLS: AgateLook = { ...GROUND, crustDepth: 6, crumble: 0, eyes: undefined };

/** Far away it is as sharp as right here. Only the colors tell the rows apart. */
const RIDGES: readonly RidgeLook[] = [
  {
    closeness: 0.08,
    line: 430,
    height: 128,
    hillWidth: 470,
    steps: 0,
    stone: {
      ...HILLS,
      seed: 'far bare hills',
      layers: ['#7c4a44', '#8d584c', '#6a3d3c'],
      thickness: [5, 22],
      seam: '#b98a70',
      crust: '#c79c80',
      deep: '#3a2029',
      deepAt: 170,
      waves: { height: 26, width: 260 },
      light: { ...LIGHT, strength: 0.7 },
    },
    wire: { strength: 0.38, spacing: 74 },
  },
  {
    closeness: 0.22,
    line: 470,
    height: 112,
    hillWidth: 400,
    steps: 0.35,
    stone: {
      ...HILLS,
      seed: 'middle bare hills',
      layers: ['#4c2a30', '#5d3436', '#3f2229', '#6d403c'],
      thickness: [5, 24],
      seam: '#96634f',
      crust: '#a87860',
      deep: '#24121c',
      deepAt: 200,
      waves: { height: 32, width: 300 },
      light: { ...LIGHT, strength: 0.7 },
    },
    wire: { strength: 0.55, spacing: 70 },
  },
  {
    closeness: 0.44,
    line: 516,
    height: 84,
    hillWidth: 340,
    steps: 0.5,
    stone: {
      ...HILLS,
      seed: 'near bare hills',
      layers: ['#2c1820', '#392026', '#231219', '#46282b'],
      thickness: [5, 26],
      seam: '#6b4038',
      crust: '#7c5044',
      deep: '#150a12',
      deepAt: 240,
      waves: { height: 36, width: 320 },
      light: { ...LIGHT, strength: 0.65 },
    },
    wire: { strength: 0.75, spacing: 66 },
  },
];

const SKY: SkyPlan = {
  width: 1440,
  height: 860,
  star: { x: 830, y: 178, radius: 132 },
  look: {
    seed: 'bare rock',
    // The rings are so dark that you only see them when you look for them.
    colors: ['#3a1410', '#230d10', '#150910', '#0d070d', '#08060c', '#06050a', '#05040a'],
    reach: 900,
    flatten: 1,
    rings: { width: 70, strength: 0.02 },
    wobble: 60,
  },
  farStars: {
    seed: 'black noon',
    height: 560,
    count: 760,
    // Only the glare of the star hides some of them.
    brightnessAt: (x, y) => Math.min(1, Math.max(0, Math.hypot((x - 0.576) * 1440, y * 560 - 178) / 330 - 0.35)),
  },
  heightAt: ({ scrollY }, terrain) => -40 + (terrain.height - scrollY) * 0.03,
};

export function createBare(kit: ArtKit): WorldArt {
  const sky = addSky(kit, SKY);
  const parts: Living[] = [sky];
  RIDGES.forEach((ridge, order) => addRidge(kit, ridge, order));
  const slabs = new Agate(SLABS);
  addLandmarks(kit, new Agate(ROCKS));
  const stones = new SingingStones(
    kit,
    ROCKS,
    { seam: '#ffd3a0', body: '#8a2f1a' },
    new Random('bare singers'),
    stonesOn(kit),
  );
  const inside = new Agate(ALCOVES);
  const shades = addShelters(kit, { roof: slabs, inside }, LIGHT, new Random('bare shelters'));
  addLand(kit, new Agate(GROUND));
  addLedges(kit, slabs);
  const pebbles = { count: 92, width: [8, 44], depth: DEPTH.onLand } as const;
  scatterStones(kit, new Agate(PEBBLES), new Random('bare pebbles'), pebbles);

  // All stones awake: the finest dust begins to float, although there is no air to carry it.
  const chorus = new Motes(
    kit,
    {
      count: 120,
      color: '#ffe3c0',
      size: [2, 7],
      opacity: [0.1, 0.95],
      drift: { x: 0, y: -26 },
      gustSpeed: 0,
      sway: 10,
      shines: true,
    },
    DEPTH.behindLand + 3,
  );
  chorus.strength = 0;
  // Without air, dust does not hang around. It flies up and falls right down again.
  const puffs = new Puffs(kit, { color: '#ecd6ba', size: 30, seconds: 0.45, opacity: 0.6 });
  parts.push(stones, chorus, puffs, new Foreground(kit, { color: '#080508', isSharp: true }));
  const update = (moment: Moment): void => parts.forEach((part) => part.update(moment));
  return { star: sky.star, update, stones, chorus, puffs, shades };
}

/** Rocks and columns that stand behind the path. */
function addLandmarks(kit: ArtKit, stone: Agate): void {
  const { terrain } = kit;
  const random = new Random('bare landmarks');
  const place = (x: number, points: (y: number) => ReturnType<typeof boulder>): void =>
    addStone(kit, stone, points(terrain.groundY(x)), DEPTH.behindLand);

  place(480, (y) => boulder(random, 480, y + 6, 120, 62));
  place(1150, (y) => standingStone(random, 1150, y, 62, 132, 10));
  place(2010, (y) => boulder(random, 2010, y, 90, 48));
  place(2860, (y) => boulder(random, 2860, y, 170, 92));
  place(3330, (y) => standingStone(random, 3330, y, 70, 160, -18));
  place(3930, (y) => boulder(random, 3930, y, 150, 74));
  place(4420, (y) => pillar(random, 4420, y - 128, y + 10, 50));
  place(4800, (y) => boulder(random, 4800, y, 180, 88));
  place(5930, (y) => standingStone(random, 5930, y, 58, 120, 12));
}
