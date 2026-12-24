import { VIEW } from '../../config/tuning';
import { Agate, type AgateLook } from '../agate';
import { Aurora } from '../aurora';
import { Foreground } from '../foreground';
import { DEPTH, type ArtKit, type Living, type Moment, type SkyArt, type WorldArt } from '../kit';
import { addLand, addLedges, addStone } from '../land';
import { Motes } from '../motes';
import { Puffs } from '../puffs';
import { Random } from '../random';
import { addRidge, type RidgeLook } from '../ridges';
import { SingingStones } from '../singingStones';
import { paintSky, paintStars, SKY_SCALE } from '../sky';
import { Star } from '../star';
import { STAR_LOOKS } from '../starLooks';
import { boulder, scatterStones, standingStone } from '../stones';
import { ShootingStars, Veils } from '../weather';

/**
 * TRAPPIST-1 h: dark, blue and still. The star is small and far, and the sky
 * stays black even by day, because there may be no air to light up.
 */

/** The star is on the right here, so every edge shines on its right side. */
const LIGHT: AgateLook['light'] = { color: '#ffb0a0', x: 0.86, y: -0.5, strength: 0.55 };

const GROUND: AgateLook = {
  seed: 'quiet ice',
  layers: [
    '#4f93c4', '#2b5c96', '#8cc6e2', '#1f4279', '#3b75ab', '#5a5fae', '#17315f', '#6fb0d6',
    '#264a86', '#403f86',
  ],
  thickness: [4, 32],
  seam: '#e2f6ff',
  seamGlow: 0.25,
  crust: '#e9f4ff',
  crustDepth: 10,
  rim: 6,
  crumble: 3,
  deep: '#070c22',
  deepAt: 460,
  waves: { height: 46, width: 520 },
  eyes: { every: 760, radius: 80, rings: 170 },
  light: LIGHT,
};

/** Tall ice behind the path. Paler and calmer than the ground. */
const SPIRES: AgateLook = {
  ...GROUND,
  seed: 'ice spires',
  layers: ['#5d8fbd', '#7fb3d6', '#44709f', '#a9d3e8', '#5a69a8', '#36598c'],
  thickness: [3, 17],
  crustDepth: 5,
  crumble: 0,
  deepAt: 1400,
  waves: { height: 18, width: 160 },
  eyes: undefined,
};

const LUMPS: AgateLook = {
  ...SPIRES,
  seed: 'ice lumps',
  thickness: [2, 7],
  crustDepth: 3,
  rim: 3,
};

const HILLS: AgateLook = { ...GROUND, crustDepth: 6, crumble: 0, eyes: undefined };

const RIDGES: readonly RidgeLook[] = [
  {
    closeness: 0.08,
    line: 440,
    height: 78,
    hillWidth: 600,
    steps: 0.9,
    stone: {
      ...HILLS,
      seed: 'far ice',
      layers: ['#26386b', '#2f4478', '#223161'],
      thickness: [6, 24],
      seam: '#5b78ac',
      crust: '#6f8cbe',
      deep: '#1d2b57',
      deepAt: 180,
      waves: { height: 22, width: 320 },
      light: { ...LIGHT, strength: 0.25 },
    },
    wire: { strength: 0.38, spacing: 74 },
  },
  {
    closeness: 0.22,
    line: 470,
    height: 104,
    hillWidth: 460,
    steps: 0.55,
    stone: {
      ...HILLS,
      seed: 'middle ice',
      layers: ['#1f3264', '#294076', '#1a2a57', '#334f88'],
      thickness: [6, 26],
      seam: '#5f86bb',
      crust: '#7ea3d2',
      deep: '#15224a',
      deepAt: 220,
      waves: { height: 30, width: 320 },
      light: { ...LIGHT, strength: 0.35 },
    },
    wire: { strength: 0.55, spacing: 70 },
  },
  {
    closeness: 0.44,
    line: 516,
    height: 86,
    hillWidth: 400,
    steps: 0.8,
    stone: {
      ...HILLS,
      seed: 'near ice',
      layers: ['#18284f', '#20376a', '#132042', '#28457c'],
      thickness: [5, 28],
      seam: '#4f79b0',
      crust: '#89b1dc',
      deep: '#0d1735',
      deepAt: 260,
      waves: { height: 36, width: 340 },
      light: { ...LIGHT, strength: 0.42 },
    },
    wire: { strength: 0.75, spacing: 66 },
  },
];

/** The sky picture is a bit larger than the view, because it moves slightly. */
const SKY = { width: 1480, height: 900, starX: 1010, starY: 420, starRadius: 50 };

export function createIce(kit: ArtKit): WorldArt {
  const sky = addSky(kit);
  const parts: Living[] = [sky];
  RIDGES.forEach((ridge, order) => addRidge(kit, ridge, order));
  addSpires(kit);
  const stones = new SingingStones(
    kit,
    SPIRES,
    { seam: '#8ff0ff', body: '#0d3a5c' },
    new Random('ice singers'),
  );
  const chorus = new Aurora(kit, {
    low: '#58ffc0',
    high: '#5a58ff',
    curtains: [
      { y: 250, height: 360, strength: 0.62, closeness: 0.02 },
      { y: 345, height: 300, strength: 0.42, closeness: 0.05 },
    ],
  });
  const puffs = new Puffs(kit, { color: '#eef8ff', size: 40, seconds: 1.3, opacity: 0.55 });
  parts.push(stones, chorus, puffs, new ShootingStars(kit));

  const ground = new Agate(GROUND);
  addLand(kit, ground);
  addLedges(kit, ground);
  const lumps = { count: 70, width: [8, 38], depth: DEPTH.onLand } as const;
  scatterStones(kit, new Agate(LUMPS), new Random('ice lumps'), lumps);

  parts.push(
    new Motes(
      kit,
      {
        count: 64,
        color: '#eaf5ff',
        size: [1.5, 5],
        opacity: [0.15, 0.7],
        drift: { x: -9, y: 15 },
        gustSpeed: 130,
        sway: 16,
        shines: false,
      },
      DEPTH.air,
    ),
    new Veils(kit, '#dcefff', 0.26),
    new Foreground(kit, { color: '#060b1f', isSharp: true }),
  );
  const update = (moment: Moment): void => parts.forEach((part) => part.update(moment));
  return { star: sky.star, update, stones, chorus, puffs };
}

function addSky({ scene, stage, pictures, terrain, isStill }: ArtKit): SkyArt {
  const picture = pictures.paintSoft(SKY.width / SKY_SCALE, SKY.height / SKY_SCALE, (context) =>
    paintSky(context, {
      seed: 'quiet ice',
      center: { x: SKY.starX, y: SKY.starY },
      colors: [
        '#8a4450', '#54304f', '#33284f', '#22234c', '#171d44', '#10173a', '#0b1130', '#080d26',
      ],
      reach: 1050,
      flatten: 1.25,
      rings: { width: 70, strength: 0.03 },
      wobble: 110,
    }),
  );
  const starField = { width: SKY.width, height: 560 };
  const stars = pictures.paint(starField.width, starField.height, (context) =>
    paintStars(context, starField, new Random('ice stars'), 620, (x, y) => {
      const nearStar = Math.hypot(x - SKY.starX / SKY.width, (y - 0.75) * 0.5);
      return (1 - y * 0.6) * Math.min(1, nearStar * 3);
    }),
  );
  const backdrop = [
    stage.addPainted(scene.add.image(0, 0, picture).setScale(SKY_SCALE), DEPTH.sky),
    stage.addPainted(scene.add.image(0, 0, stars), DEPTH.sky + 1),
  ];
  for (const image of backdrop) image.setOrigin(0).setScrollFactor(0);

  const star = new Star(scene, { ...STAR_LOOKS.ice, radius: SKY.starRadius }, isStill);
  stage.addMeasured(star.shape.setScrollFactor(0), DEPTH.skyObjects);

  return {
    star: () => ({ x: star.shape.x, y: star.shape.y, radius: SKY.starRadius }),
    update({ along, scrollY }: Moment): void {
      const x = -along * (SKY.width - VIEW.width);
      // From the top of the ice tower you look a little further down the sky.
      const y = -130 + (terrain.height - VIEW.height - scrollY) * 0.06;
      for (const image of backdrop) image.setPosition(x, y);
      star.shape.setPosition(x + SKY.starX, y + SKY.starY);
    },
  };
}

/** Big spires, among them the two that carry the ledges of the ice tower. */
function addSpires(kit: ArtKit): void {
  const { terrain } = kit;
  const ice = new Agate(SPIRES);
  const random = new Random('ice spires');
  const spire = (x: number, width: number, height: number, lean: number): void =>
    addStone(kit, ice, standingStone(random, x, terrain.groundY(x), width, height, lean), DEPTH.behindLand);
  const lump = (x: number, width: number, height: number): void =>
    addStone(kit, ice, boulder(random, x, terrain.groundY(x), width, height), DEPTH.behindLand);

  spire(4290, 250, 800, 10);
  spire(4560, 130, 662, 0);
  spire(4140, 110, 300, -30);

  spire(210, 80, 150, -18);
  lump(980, 170, 80);
  lump(3230, 140, 74);
  spire(6400, 86, 160, -22);
  lump(6700, 210, 110);
}
