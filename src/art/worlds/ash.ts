import type Phaser from 'phaser';
import { MOVE } from '../../config/tuning';
import type { Updraft } from '../../data/adventure';
import { relativeGravity } from '../../logic/gravity';
import { Agate, type AgateLook } from '../agate';
import type { Point } from '../field';
import { Foreground } from '../foreground';
import { createGlow } from '../glow';
import { addTagged } from '../honest';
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
import { LavaDrops, Veils } from '../weather';
import { addLavaPools } from './lavaPools';
import { Volcano } from './volcano';

/**
 * LP 791-18 d: gray ash and yellow sulfur below a volcano that cannot sleep. The
 * star hangs low on the right side, and everything glows like the end of a hot day.
 */

const LIGHT: AgateLook['light'] = { color: '#ffc88a', x: 0.82, y: -0.6, strength: 0.7 };

const GROUND: AgateLook = {
  seed: 'restless ground',
  layers: [
    '#6e5e6c', '#8a7880', '#54465a', '#d9a244', '#7a6672', '#a5603c', '#5f5064', '#c0a49a', '#46394e',
  ],
  thickness: [4, 32],
  seam: '#ffb45a',
  seamGlow: 0.3,
  crust: '#c9b6b0',
  crustDepth: 10,
  rim: 6,
  crumble: 4,
  deep: '#3c2140',
  deepAt: 420,
  waves: { height: 40, width: 420 },
  eyes: { every: 640, radius: 84, rings: 180 },
  light: LIGHT,
};

/** Roofs, balconies and chimneys: lighter than the ground, with a lot of sulfur. */
const SLABS: AgateLook = {
  ...GROUND,
  seed: 'restless slabs',
  layers: ['#9a8488', '#e0b45a', '#7e6a74', '#b8a09c', '#c9804a', '#8c767e', '#f0d48a'],
  thickness: [3, 13],
  seam: '#ffe6a8',
  seamGlow: 0.05,
  crust: '#dccabe',
  crustDepth: 6,
  crumble: 0,
  deep: '#5a3a4e',
  deepAt: 700,
  waves: { height: 14, width: 150 },
  eyes: undefined,
};

/** The dark back wall below a roof. */
const ALCOVES: AgateLook = {
  ...SLABS,
  seed: 'restless alcoves',
  layers: ['#3c3044', '#463850', '#34293c', '#504058'],
  seam: '#7a5a60',
  crust: '#3c3044',
  deep: '#2a2034',
  light: { ...LIGHT, strength: 0.08 },
};

const LUMPS: AgateLook = { ...SLABS, seed: 'restless lumps', thickness: [2, 7], crustDepth: 3, rim: 3, waves: { height: 8, width: 60 } };

/** Black rock with fire in its cracks. The volcano threw it here. */
const BOMBS: AgateLook = {
  ...GROUND,
  seed: 'restless bombs',
  layers: ['#3a2f3e', '#4c3c48', '#2c2332', '#5c4450'],
  thickness: [3, 12],
  seam: '#ff9a3c',
  seamGlow: 0.8,
  crust: '#6e5a62',
  crustDepth: 4,
  crumble: 0,
  deepAt: 900,
  eyes: undefined,
};

const HILLS: AgateLook = { ...GROUND, crustDepth: 6, crumble: 0, eyes: undefined };

const MOUNTAIN: AgateLook = {
  ...HILLS,
  seed: 'the restless mountain',
  layers: ['#7c5468', '#8e6070', '#6c4860', '#a26c6c', '#765066'],
  thickness: [8, 26],
  seam: '#d99a72',
  seamGlow: 0.1,
  crust: '#b0807a',
  deep: '#a06a6c',
  deepAt: 240,
  waves: { height: 22, width: 200 },
  light: { ...LIGHT, strength: 0.5 },
};

const RIDGES: readonly RidgeLook[] = [
  {
    closeness: 0.09,
    line: 462,
    height: 62,
    hillWidth: 480,
    steps: 0.2,
    stone: {
      ...HILLS,
      seed: 'far ash hills',
      layers: ['#a8706a', '#b87e6e', '#986262', '#c99274'],
      thickness: [6, 22],
      seam: '#e8b884',
      crust: '#cf9a80',
      deep: '#a86c66',
      deepAt: 180,
      waves: { height: 20, width: 340 },
      light: { ...LIGHT, strength: 0.34 },
    },
    wire: { strength: 0.38, spacing: 74 },
  },
  {
    closeness: 0.22,
    line: 494,
    height: 84,
    hillWidth: 420,
    steps: 0.35,
    stone: {
      ...HILLS,
      seed: 'middle ash hills',
      layers: ['#855868', '#98666c', '#744c62', '#b8804e', '#8c5e68'],
      thickness: [6, 24],
      seam: '#e8a860',
      crust: '#b08a84',
      deep: '#74465e',
      deepAt: 210,
      waves: { height: 26, width: 340 },
      light: { ...LIGHT, strength: 0.44 },
    },
    wire: { strength: 0.55, spacing: 70 },
  },
  {
    closeness: 0.43,
    line: 532,
    height: 74,
    hillWidth: 360,
    steps: 0.3,
    stone: {
      ...HILLS,
      seed: 'near ash hills',
      layers: ['#5e485e', '#6e5668', '#503c54', '#95683f', '#64506a'],
      thickness: [5, 24],
      seam: '#e0904a',
      crust: '#96808a',
      deep: '#43294a',
      deepAt: 230,
      waves: { height: 30, width: 350 },
      light: { ...LIGHT, strength: 0.54 },
    },
    wire: { strength: 0.75, spacing: 66 },
  },
];

const SKY: SkyPlan = {
  width: 1440,
  height: 940,
  star: { x: 1010, y: 352, radius: 82 },
  look: {
    seed: 'restless sky',
    colors: [
      '#ffe29a', '#ffc872', '#fba860', '#ec8658', '#d06a5c', '#a95468', '#7f4470', '#5a3666', '#3f2a58',
      '#2d2048',
    ],
    reach: 1080,
    flatten: 1.5,
    rings: { width: 58, strength: 0.07 },
    wobble: 110,
  },
  heightAt: ({ along, scrollY }) => -100 - along * 14 + Math.max(-40, Math.min(40, (410 - scrollY) * 0.06)),
};

export function createAsh(kit: ArtKit): WorldArt {
  const sky = addSky(kit, SKY);
  const volcano = new Volcano(kit, { x: 474, y: 486 }, new Agate(MOUNTAIN));
  RIDGES.forEach((ridge, order) => addRidge(kit, ridge, order));

  const slabs = new Agate(SLABS);
  const bombs = new Agate(BOMBS);
  addLandmarks(kit, bombs, slabs);
  const shades = addShelters(kit, { roof: slabs, inside: new Agate(ALCOVES) }, LIGHT, new Random('restless shelters'));
  const stones = new SingingStones(
    kit,
    { ...SLABS, layers: ['#a5603c', '#f0c552', '#7a4a4c', '#ffe9ae', '#c4703c', '#5a4a58'] },
    { seam: '#ffe08a', body: '#8a4a24' },
    new Random('restless singers'),
    stonesOn(kit),
  );
  // All stones together make sparks dance.
  const chorus = new SparkDance(kit);
  const puffs = new Puffs(kit, { color: '#cdbcb8', size: 50, seconds: 1.2, opacity: 0.62 });

  const ground = new Agate(GROUND);
  addLand(kit, ground);
  addLedges(kit, slabs);
  scatterStones(kit, new Agate(LUMPS), new Random('restless lumps'), {
    count: 74,
    width: [8, 38],
    depth: DEPTH.onLand,
  });

  const { massEarths, radiusEarths } = kit.planet;
  const gravity = relativeGravity(massEarths.value, radiusEarths.value) * MOVE.gravityAtOneG;
  const parts: Living[] = [
    sky,
    volcano,
    addLavaPools(kit),
    new LavaDrops(kit, gravity),
    stones,
    chorus,
    puffs,
    new Chimneys(kit, slabs, (kit.adventure?.updrafts ?? []).filter(({ isHot }) => isHot), () => volcano.isAwake),
    // Ash that falls as slowly as snow, and sparks that rise through it.
    new Motes(
      kit,
      {
        count: 54,
        color: '#e8d8cc',
        size: [1.4, 4.6],
        opacity: [0.18, 0.62],
        drift: { x: 14, y: 20 },
        gustSpeed: 90,
        sway: 26,
        shines: false,
      },
      DEPTH.air,
    ),
    new Motes(
      kit,
      {
        count: 20,
        color: '#ffb04a',
        size: [1.4, 3.6],
        opacity: [0.3, 0.9],
        drift: { x: 10, y: -30 },
        gustSpeed: 120,
        sway: 18,
        shines: true,
      },
      DEPTH.air,
    ),
    new Veils(kit, '#6a5060', 0.3),
    new Foreground(kit, { color: '#2c1c30', isSharp: true }),
  ];
  const update = (moment: Moment): void => parts.forEach((part) => part.update(moment));
  return { star: sky.star, update, stones, chorus, puffs, shades, volcano };
}

/** Rocks that came down long ago, and pillars below the high balconies. */
function addLandmarks(kit: ArtKit, bombs: Agate, slabs: Agate): void {
  const { terrain } = kit;
  const random = new Random('restless landmarks');
  const place = (stone: Agate, x: number, points: (y: number) => Point[]): void =>
    addStone(kit, stone, points(terrain.groundY(x)), DEPTH.behindLand);

  place(slabs, 250, (y) => pillar(random, 250, 596, y + 12, 46));
  place(slabs, 130, (y) => pillar(random, 130, 416, y + 12, 50));
  place(slabs, 1880, (y) => pillar(random, 1880, 396, y + 12, 54));
  place(slabs, 6375, (y) => pillar(random, 6375, 431, y + 12, 48));
  place(bombs, 1560, (y) => boulder(random, 1560, y, 120, 70));
  place(bombs, 2240, (y) => boulder(random, 2240, y, 150, 92));
  place(bombs, 3820, (y) => standingStone(random, 3820, y, 86, 170, 22));
  place(bombs, 4240, (y) => boulder(random, 4240, y, 130, 74));
  place(bombs, 5050, (y) => boulder(random, 5050, y, 170, 96));
  place(bombs, 5440, (y) => standingStone(random, 5440, y, 92, 190, -18));
  place(bombs, 6170, (y) => boulder(random, 6170, y, 110, 66));
  place(bombs, 6820, (y) => boulder(random, 6820, y, 140, 80));
  place(bombs, 8060, (y) => standingStone(random, 8060, y, 100, 230, 14));
}

/** Two crooked stones on both sides of a hole that glows. Hot air comes out while the volcano is awake. */
class Chimneys implements Living {
  private readonly glows: readonly Phaser.GameObjects.Image[];
  private readonly steam: Puffs;
  private untilSteam = 0;

  constructor(
    private readonly kit: ArtKit,
    stone: Agate,
    private readonly places: readonly Updraft[],
    private readonly isBlowing: () => boolean,
  ) {
    const { scene, stage, terrain } = kit;
    const random = new Random('restless chimneys');
    this.glows = places.map(({ x, width }) => {
      for (const side of [-1, 1]) {
        const at = x + side * (width / 2 + 16);
        addStone(kit, stone, standingStone(random, at, terrain.groundY(at), 46, random.between(74, 104), -side * 16), DEPTH.behindLand + 7);
      }
      addMouth(kit, x, terrain.groundY(x), width);
      return stage.addPainted(createGlow(scene, 0xff8a3c, x, terrain.groundY(x) - 26), DEPTH.onLand + 2);
    });
    this.steam = new Puffs(kit, { color: '#ffe6c8', size: 46, seconds: 1.6, opacity: 0.4 });
  }

  update(moment: Moment): void {
    const isStill = this.kit.isStill();
    this.glows.forEach((glow, i) => {
      const beat = isStill ? 0.5 : 0.5 + 0.5 * Math.sin(moment.time * 1.8 + i * 2);
      glow.setDisplaySize(this.places[i].width * 2, 170 + 30 * beat).setAlpha((this.isBlowing() ? 0.72 : 0.36) + 0.2 * beat);
    });
    // Even while it sleeps, a bit of steam shows where the hot air will come from.
    this.untilSteam -= moment.seconds;
    if (this.untilSteam <= 0) {
      this.untilSteam = this.isBlowing() ? 0.22 : 0.9;
      for (const { x } of this.places) {
        if (Math.abs(x - moment.scrollX - 640) < 760) this.steam.burst(x, this.kit.terrain.groundY(x) - 14, this.isBlowing() ? 0.7 : 0.2);
      }
    }
    this.steam.update(moment);
  }
}

/** The hole itself, with a rim of stone and fire deep inside. */
function addMouth(kit: ArtKit, x: number, y: number, width: number): void {
  const size = { width: width + 34, height: 38 };
  const middle = { x: size.width / 2, y: 17 };
  const rim = new Path2D();
  rim.ellipse(middle.x, middle.y, size.width / 2 - 4, 14, 0, 0, Math.PI * 2);
  const hole = new Path2D();
  hole.ellipse(middle.x, middle.y - 1, size.width / 2 - 15, 8.5, 0, 0, Math.PI * 2);
  addTagged(kit, {
    tag: 'imagined',
    x: x - middle.x,
    y: y - middle.y + 5,
    ...size,
    depth: DEPTH.onLand + 1,
    outline: rim,
    net: hole,
    draw: (context) => {
      context.lineWidth = 3;
      context.strokeStyle = '#3c2140';
      context.stroke(rim);
      const stone = context.createLinearGradient(0, 2, 0, 32);
      stone.addColorStop(0, '#dccabe');
      stone.addColorStop(1, '#8c6a68');
      context.fillStyle = stone;
      context.fill(rim);
      const fire = context.createRadialGradient(middle.x, middle.y + 5, 2, middle.x, middle.y + 5, size.width / 2 - 15);
      for (const [at, color] of [[0, '#ffe08a'], [0.35, '#ff8a32'], [0.75, '#a8341c'], [1, '#4a1a2a']] as const) {
        fire.addColorStop(at, color);
      }
      context.fillStyle = fire;
      context.fill(hole);
      context.lineWidth = 2;
      context.stroke(hole);
    },
  });
}

/** What the sky does once all stones sing: sparks rise and swing together, like dancers. */
class SparkDance implements Living {
  strength = 0;
  private readonly sparks: readonly Phaser.GameObjects.Image[];

  constructor(private readonly kit: ArtKit) {
    const { scene, stage } = kit;
    this.sparks = Array.from({ length: 48 }, (_, i) =>
      stage
        .addPainted(createGlow(scene, [0xffe08a, 0xff9a4a, 0xffc8a0][i % 3] ?? 0xffe08a), DEPTH.far - 5)
        .setScrollFactor(0)
        .setVisible(false),
    );
  }

  update({ time }: Moment): void {
    const isStill = this.kit.isStill();
    this.sparks.forEach((spark, i) => {
      spark.setVisible(this.strength > 0.01);
      if (this.strength <= 0.01) return;
      // Three rows, and each of them swings the other way.
      const row = i % 3;
      const along = ((i / 48 + (isStill ? 0 : time * 0.012 * (row === 1 ? -1 : 1)) + 1) % 1) * 1400 - 60;
      const swing = Math.sin(along / 118 + row * 2.1 + (isStill ? 0 : time * 0.9)) * 34;
      const size = 26 + 16 * Math.sin(i * 1.7 + (isStill ? 0 : time * 2));
      spark
        .setPosition(along, 96 + row * 62 + swing)
        .setDisplaySize(size, size)
        .setAlpha(0.8 * this.strength);
    });
  }
}
