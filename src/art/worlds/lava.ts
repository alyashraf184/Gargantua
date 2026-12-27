import { CAMERA, MOVE } from '../../config/tuning';
import { relativeGravity } from '../../logic/gravity';
import { HeatFilter } from '../../surface/heatFilter';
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
import { boulder, pillar, scatterStones } from '../stones';
import { LavaDrops } from '../weather';
import { addLavaPools } from './lavaPools';

/**
 * 55 Cancri e: dark rock with fire in its cracks, under a star that takes up a
 * good part of the sky. The light comes almost straight from above.
 */

const LIGHT: AgateLook['light'] = { color: '#ffdf9c', x: 0.32, y: -0.95, strength: 0.85 };

const GROUND: AgateLook = {
  seed: 'furnace ground',
  layers: ['#2c2227', '#3b2c31', '#1f181d', '#4a3738', '#261c21', '#35272b', '#181216'],
  thickness: [6, 38],
  seam: '#ffa63e',
  seamGlow: 1,
  crust: '#8f7a6c',
  crustDepth: 5,
  rim: 6,
  crumble: 5,
  deep: '#6e2412',
  deepAt: 360,
  waves: { height: 42, width: 380 },
  eyes: { every: 720, radius: 70, rings: 150 },
  light: LIGHT,
};

/** The stone of the roofs and columns. Lighter, so shelters are easy to spot. */
const SLABS: AgateLook = {
  ...GROUND,
  seed: 'furnace slabs',
  layers: ['#7a5f55', '#8f7163', '#664d48', '#a28370', '#574140'],
  thickness: [3, 14],
  seam: '#e0b08a',
  seamGlow: 0,
  crust: '#bba58f',
  crustDepth: 5,
  crumble: 0,
  deepAt: 1200,
  waves: { height: 14, width: 130 },
  eyes: undefined,
};

/** The back wall under the roofs, where no light arrives. */
const ALCOVES: AgateLook = {
  ...SLABS,
  seed: 'furnace alcoves',
  layers: ['#30222c', '#382832', '#2a1d28', '#403038'],
  seam: '#5a4650',
  crustDepth: 0,
  rim: 0,
  deep: '#241822',
  deepAt: 200,
  light: { ...LIGHT, strength: 0 },
};

const CINDERS: AgateLook = {
  ...GROUND,
  seed: 'furnace cinders',
  thickness: [2, 7],
  crustDepth: 2,
  rim: 3,
  crumble: 0,
  deepAt: 900,
  waves: { height: 8, width: 60 },
  eyes: undefined,
};

/** Dark rocks and tall stones that stand behind the path. */
const ROCKS: AgateLook = {
  ...GROUND,
  seed: 'furnace rocks',
  thickness: [3, 16],
  crumble: 0,
  deepAt: 900,
  eyes: undefined,
};

const HILLS: AgateLook = { ...GROUND, crumble: 0, eyes: undefined };

const RIDGES: readonly RidgeLook[] = [
  {
    closeness: 0.08,
    line: 420,
    height: 130,
    hillWidth: 400,
    steps: 0,
    stone: {
      ...HILLS,
      seed: 'far furnace',
      layers: ['#8d5230', '#9c5e36', '#7e472b'],
      thickness: [6, 24],
      seam: '#c98a4c',
      seamGlow: 0.2,
      crust: '#b5794a',
      deep: '#c0703a',
      deepAt: 190,
      waves: { height: 26, width: 300 },
      light: { ...LIGHT, strength: 0.4 },
    },
    wire: { strength: 0.38, spacing: 74 },
  },
  {
    closeness: 0.22,
    line: 462,
    height: 124,
    hillWidth: 420,
    steps: 0.25,
    stone: {
      ...HILLS,
      seed: 'middle furnace',
      layers: ['#5c3428', '#6c3e2d', '#4d2b24', '#794833'],
      thickness: [6, 26],
      seam: '#f08a3c',
      seamGlow: 0.6,
      crust: '#8a5a40',
      deep: '#7c3b22',
      deepAt: 230,
      waves: { height: 34, width: 320 },
      light: { ...LIGHT, strength: 0.5 },
    },
    wire: { strength: 0.55, spacing: 70 },
  },
  {
    closeness: 0.45,
    line: 512,
    height: 92,
    hillWidth: 360,
    steps: 0.4,
    stone: {
      ...HILLS,
      seed: 'near furnace',
      layers: ['#35211f', '#422925', '#2a1a1b', '#4e312b'],
      thickness: [6, 30],
      seam: '#ff8a30',
      seamGlow: 0.85,
      crust: '#66493c',
      deep: '#4c1e14',
      deepAt: 260,
      waves: { height: 38, width: 330 },
      light: { ...LIGHT, strength: 0.6 },
    },
    wire: { strength: 0.75, spacing: 66 },
  },
];

const SKY: SkyPlan = {
  width: 1440,
  height: 800,
  star: { x: 1000, y: 70, radius: 290 },
  look: {
    seed: 'furnace',
    colors: ['#ffe9c4', '#ffd092', '#f8a95c', '#da7a3e', '#a65233', '#70352b', '#462326', '#2b171e'],
    reach: 1200,
    flatten: 1.05,
    rings: { width: 64, strength: 0.036 },
    wobble: 100,
  },
};

export function createLava(kit: ArtKit): WorldArt {
  const sky = addSky(kit, SKY);
  const parts: Living[] = [sky, addLavaPools(kit), addHeat(kit)];
  RIDGES.forEach((ridge, order) => addRidge(kit, ridge, order));

  const ground = new Agate(GROUND);
  const slabs = new Agate(SLABS);
  addSlabs(kit, slabs);
  const stones = new SingingStones(
    kit,
    ROCKS,
    { seam: '#ffe08a', body: '#99400f' },
    new Random('furnace singers'),
    stonesOn(kit),
  );
  const inside = new Agate(ALCOVES);
  const shades = addShelters(kit, { roof: slabs, inside }, LIGHT, new Random('furnace shelters'));
  addLand(kit, ground);
  addLedges(kit, slabs);
  const cinders = { count: 80, width: [8, 40], depth: DEPTH.onLand } as const;
  scatterStones(kit, new Agate(CINDERS), new Random('furnace cinders'), cinders);

  parts.push(
    new Motes(
      kit,
      {
        count: 46,
        color: '#ffb45c',
        size: [1.5, 4.5],
        opacity: [0.1, 0.95],
        drift: { x: 12, y: -36 },
        gustSpeed: 160,
        sway: 20,
        shines: true,
      },
      DEPTH.air,
    ),
    new Foreground(kit, { color: '#120a0c', isSharp: true }),
  );

  // All stones awake: the whole land breathes out sparks.
  const chorus = new Motes(
    kit,
    {
      count: 110,
      color: '#ffe9a8',
      size: [3, 11],
      opacity: [0.1, 1],
      drift: { x: 6, y: -64 },
      gustSpeed: 160,
      sway: 34,
      shines: true,
    },
    DEPTH.behindLand + 3,
  );
  chorus.strength = 0;
  const { massEarths, radiusEarths } = kit.planet;
  const gravity = relativeGravity(massEarths.value, radiusEarths.value) * MOVE.gravityAtOneG;
  const puffs = new Puffs(kit, { color: '#c08a68', size: 34, seconds: 0.5, opacity: 0.55 });
  parts.push(stones, chorus, puffs, new LavaDrops(kit, gravity));
  const update = (moment: Moment): void => parts.forEach((part) => part.update(moment));
  return { star: sky.star, update, stones, chorus, puffs, shades };
}

/** Trembling air. It rests while the player wants less motion. */
function addHeat({ stage, planet, terrain, isStill }: ArtKit): Living {
  const filter = new HeatFilter(stage.painted);
  stage.painted.filters.internal.add(filter);
  const usualGround = terrain.groundY(planet.layout.shipX);
  return {
    update({ scrollY }: Moment): void {
      filter.setActive(!isStill());
      filter.groundLine = Math.max(CAMERA.feetLine, usualGround - scrollY);
    },
  };
}

/** Columns under the high ramp, and a few rocks to walk past. */
function addSlabs(kit: ArtKit, stone: Agate): void {
  const { terrain } = kit;
  const random = new Random('furnace slabs');
  for (const [x, top, width] of [[3768, 352, 58], [3912, 352, 64], [4070, 414, 54], [4205, 476, 48]] as const) {
    addStone(kit, stone, pillar(random, x, top, terrain.groundY(x) + 10, width), DEPTH.behindLand - 1);
  }
  const rock = new Agate(ROCKS);
  const lump = (x: number, width: number, height: number): void =>
    addStone(kit, rock, boulder(random, x, terrain.groundY(x), width, height), DEPTH.behindLand);

  lump(740, 170, 84);
  lump(2470, 130, 60);
}
