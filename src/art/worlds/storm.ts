import { Agate, type AgateLook } from '../agate';
import { Aurora } from '../aurora';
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
import { Veils } from '../weather';

/**
 * TRAPPIST-1 g: jade stone under long violet clouds. Everything here leans to
 * the right, because that is where the wind goes.
 */

const LIGHT: AgateLook['light'] = { color: '#ffb596', x: -0.86, y: -0.5, strength: 0.6 };

const GROUND: AgateLook = {
  seed: 'endless storm',
  layers: [
    '#2f8074', '#1b5458', '#62b89c', '#143f48', '#3f9886', '#a5dcc0', '#205f66', '#54568c',
    '#174a50', '#2c7470',
  ],
  thickness: [4, 30],
  seam: '#e8fbe9',
  seamGlow: 0.18,
  crust: '#ecf8f0',
  crustDepth: 9,
  rim: 6,
  crumble: 4,
  deep: '#06171f',
  deepAt: 480,
  // Long and flat, like something that the wind has combed.
  waves: { height: 40, width: 640 },
  eyes: { every: 690, radius: 84, rings: 180 },
  light: LIGHT,
};

/** Stones that the wind has polished for a very long time. */
const POLISHED: AgateLook = {
  ...GROUND,
  seed: 'polished stones',
  layers: ['#4f9f92', '#79c4aa', '#3a7f7c', '#b4e4cc', '#6f73a8', '#2f6c6e'],
  thickness: [3, 15],
  crustDepth: 4,
  crumble: 0,
  deepAt: 1100,
  waves: { height: 20, width: 190 },
  eyes: undefined,
};

const PEBBLES: AgateLook = {
  ...POLISHED,
  seed: 'storm pebbles',
  thickness: [2, 7],
  crustDepth: 3,
  rim: 3,
};

/** The dark back wall below a roof. */
const ALCOVES: AgateLook = {
  ...POLISHED,
  seed: 'storm alcoves',
  layers: ['#123a42', '#1a4a4f', '#0f303a', '#22565a'],
  crust: '#123a42',
  seam: '#3f7a78',
  light: { ...LIGHT, strength: 0.15 },
};

const HILLS: AgateLook = { ...GROUND, crustDepth: 6, crumble: 0, eyes: undefined };

const RIDGES: readonly RidgeLook[] = [
  {
    closeness: 0.08,
    line: 432,
    height: 74,
    hillWidth: 640,
    steps: 0.25,
    stone: {
      ...HILLS,
      seed: 'far storm hills',
      layers: ['#5f7f94', '#6d8ea0', '#55738a'],
      thickness: [6, 24],
      seam: '#a9c6cc',
      crust: '#b9d3d4',
      deep: '#567890',
      deepAt: 180,
      waves: { height: 20, width: 380 },
      light: { ...LIGHT, strength: 0.28 },
    },
    wire: { strength: 0.38, spacing: 74 },
  },
  {
    closeness: 0.22,
    line: 468,
    height: 98,
    hillWidth: 520,
    steps: 0.4,
    stone: {
      ...HILLS,
      seed: 'middle storm hills',
      layers: ['#336a76', '#3f7c84', '#2a5a69', '#4c8d8f'],
      thickness: [6, 26],
      seam: '#8fc4ba',
      crust: '#a3d2c6',
      deep: '#2c5e70',
      deepAt: 220,
      waves: { height: 28, width: 400 },
      light: { ...LIGHT, strength: 0.38 },
    },
    wire: { strength: 0.55, spacing: 70 },
  },
  {
    closeness: 0.44,
    line: 514,
    height: 84,
    hillWidth: 430,
    steps: 0.55,
    stone: {
      ...HILLS,
      seed: 'near storm hills',
      layers: ['#1b4a55', '#245b62', '#163e4b', '#2f6d6e'],
      thickness: [5, 28],
      seam: '#66a89c',
      crust: '#86bfae',
      deep: '#143a48',
      deepAt: 260,
      waves: { height: 34, width: 420 },
      light: { ...LIGHT, strength: 0.46 },
    },
    wire: { strength: 0.75, spacing: 66 },
  },
];

const SKY: SkyPlan = {
  width: 1540,
  height: 920,
  star: { x: 470, y: 420, radius: 70 },
  look: {
    seed: 'endless storm',
    colors: [
      '#ffcf9c', '#f3a488', '#b98a9a', '#857f9f', '#5f7c96', '#41687f', '#2c5268', '#1d3d52',
      '#132b3d',
    ],
    reach: 1180,
    // Very flat rings look like long clouds that race around the planet.
    flatten: 2.5,
    rings: { width: 52, strength: 0.055 },
    wobble: 150,
  },
  heightAt: ({ along, scrollY }, terrain) => -150 - along * 40 + (terrain.height - scrollY) * 0.03,
};

export function createStorm(kit: ArtKit): WorldArt {
  const sky = addSky(kit, SKY);
  const parts: Living[] = [sky];
  RIDGES.forEach((ridge, order) => addRidge(kit, ridge, order));
  const polished = new Agate(POLISHED);
  addLandmarks(kit, polished);
  const shades = addShelters(
    kit,
    { roof: polished, inside: new Agate(ALCOVES) },
    LIGHT,
    new Random('storm shelters'),
  );
  const stones = new SingingStones(
    kit,
    POLISHED,
    { seam: '#c6ffdc', body: '#14564f' },
    new Random('storm singers'),
    stonesOn(kit),
  );
  const chorus = new Aurora(kit, {
    low: '#9dffc8',
    high: '#8a6cff',
    curtains: [
      { y: 240, height: 330, strength: 0.6, closeness: 0.03 },
      { y: 330, height: 270, strength: 0.42, closeness: 0.06 },
    ],
  });
  const puffs = new Puffs(kit, { color: '#eefaf2', size: 44, seconds: 1, opacity: 0.55 });
  parts.push(stones, chorus, puffs);

  const ground = new Agate(GROUND);
  addLand(kit, ground);
  addLedges(kit, ground);
  const pebbles = { count: 84, width: [8, 40], depth: DEPTH.onLand } as const;
  scatterStones(kit, new Agate(PEBBLES), new Random('storm pebbles'), pebbles);

  parts.push(
    new Motes(
      kit,
      {
        count: 70,
        color: '#f2fff6',
        size: [1.5, 5],
        opacity: [0.12, 0.65],
        drift: { x: 74, y: 13 },
        gustSpeed: 520,
        sway: 18,
        shines: false,
      },
      DEPTH.air,
    ),
    new Veils(kit, '#e6f6ee', 0.4),
    new Foreground(kit, { color: '#06161d', isSharp: false }),
  );
  const update = (moment: Moment): void => parts.forEach((part) => part.update(moment));
  return { star: sky.star, update, stones, chorus, puffs, shades };
}

/** Columns that carry the wind tower, and stones that lean with the wind. */
function addLandmarks(kit: ArtKit, stone: Agate): void {
  const { terrain } = kit;
  const random = new Random('storm landmarks');
  const place = (x: number, points: (y: number) => ReturnType<typeof boulder>): void =>
    addStone(kit, stone, points(terrain.groundY(x)), DEPTH.behindLand);

  place(3210, (y) => pillar(random, 3210, 480, y + 12, 86));
  place(3420, (y) => pillar(random, 3420, 486, y + 12, 54));
  place(420, (y) => standingStone(random, 420, y, 74, 150, 30));
  place(1990, (y) => boulder(random, 1990, y, 170, 92));
  place(2960, (y) => standingStone(random, 2960, y, 70, 170, 44));
  place(4900, (y) => boulder(random, 4900, y, 150, 78));
  place(5900, (y) => standingStone(random, 5900, y, 60, 128, 34));
  place(6700, (y) => boulder(random, 6700, y, 160, 88));
}
