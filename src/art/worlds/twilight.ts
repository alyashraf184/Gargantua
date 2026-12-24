import Phaser from 'phaser';
import { VIEW } from '../../config/tuning';
import { Agate, type AgateLook } from '../agate';
import { Aurora } from '../aurora';
import { css, mixColors, rgb, type Rgb } from '../color';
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
import { pillar, scatterStones, standingStone, boulder } from '../stones';
import { Veils } from '../weather';

/**
 * TRAPPIST-1 e: a permanent sunset. The left end of the world is on the bright
 * side of the planet and the right end is on the dark side.
 */

const LIGHT: AgateLook['light'] = { color: '#ff9a5c', x: -0.92, y: -0.4, strength: 0.75 };

const GROUND: AgateLook = {
  seed: 'twilight ground',
  layers: ['#5a2a30', '#8d4437', '#c07a52', '#6d3140', '#3a1e30', '#7c4a4c', '#a85a44', '#4a2538'],
  thickness: [4, 34],
  seam: '#ffd7a4',
  seamGlow: 0.15,
  crust: '#d99a6c',
  crustDepth: 7,
  rim: 7,
  crumble: 7,
  deep: '#1c0f20',
  deepAt: 520,
  waves: { height: 60, width: 420 },
  eyes: { every: 620, radius: 90, rings: 190 },
  light: LIGHT,
  tint: dayToNight,
};

/** Rocks that stand behind the path. Paler, so nobody mistakes them for a wall. */
const LANDMARK: AgateLook = {
  ...GROUND,
  seed: 'twilight landmarks',
  layers: ['#7a3a42', '#9c5246', '#5c2b3c', '#b8744f', '#6b3644', '#e0a878', '#4f2636'],
  thickness: [3, 15],
  crustDepth: 4,
  crumble: 0,
  deepAt: 900,
  waves: { height: 14, width: 120 },
  eyes: undefined,
};

const PEBBLES: AgateLook = {
  ...LANDMARK,
  seed: 'twilight pebbles',
  thickness: [2, 7],
  crustDepth: 2,
  rim: 3,
  light: { ...LIGHT, strength: 0.5 },
};

const HILLS: AgateLook = {
  ...GROUND,
  crustDepth: 5,
  crumble: 0,
  eyes: undefined,
  tint: undefined,
};

const RIDGES: readonly RidgeLook[] = [
  {
    closeness: 0.1,
    line: 422,
    height: 84,
    hillWidth: 520,
    steps: 0.35,
    stone: {
      ...HILLS,
      seed: 'far hills',
      layers: ['#a04f58', '#b35d58', '#93485a'],
      thickness: [5, 22],
      seam: '#d98a78',
      crust: '#c97468',
      deep: '#cf6a58',
      deepAt: 170,
      waves: { height: 26, width: 300 },
      light: { ...LIGHT, strength: 0.32 },
    },
    wire: { strength: 0.38, spacing: 74 },
  },
  {
    closeness: 0.24,
    line: 458,
    height: 96,
    hillWidth: 430,
    steps: 0.85,
    stone: {
      ...HILLS,
      seed: 'middle hills',
      layers: ['#6d3247', '#80404c', '#5c2a42', '#8d4a4c'],
      thickness: [5, 26],
      seam: '#c9806a',
      crust: '#a35a56',
      deep: '#93484f',
      deepAt: 200,
      waves: { height: 34, width: 320 },
      light: { ...LIGHT, strength: 0.42 },
    },
    wire: { strength: 0.55, spacing: 70 },
  },
  {
    closeness: 0.45,
    line: 505,
    height: 84,
    hillWidth: 380,
    steps: 0.6,
    stone: {
      ...HILLS,
      seed: 'near hills',
      layers: ['#46203a', '#582a3e', '#3a1a34', '#663242'],
      thickness: [5, 28],
      seam: '#a86257',
      crust: '#7d4049',
      deep: '#4c2338',
      deepAt: 260,
      waves: { height: 40, width: 340 },
      light: { ...LIGHT, strength: 0.5 },
    },
    wire: { strength: 0.75, spacing: 66 },
  },
];

export function createTwilight(kit: ArtKit): WorldArt {
  const sky = addSky(kit);
  const parts: Living[] = [sky];
  RIDGES.forEach((ridge, order) => addRidge(kit, ridge, order));
  parts.push(addNight(kit));
  addLandmarks(kit);
  const stones = new SingingStones(
    kit,
    LANDMARK,
    { seam: '#ffcf7a', body: '#94501f' },
    new Random('twilight singers'),
  );
  const chorus = new Aurora(kit, {
    low: '#7dffd0',
    high: '#a04fd8',
    curtains: [
      { y: 262, height: 330, strength: 0.5, closeness: 0.03 },
      { y: 330, height: 250, strength: 0.32, closeness: 0.06 },
    ],
  });
  const puffs = new Puffs(kit, { color: '#e8b48c', size: 46, seconds: 0.8, opacity: 0.5 });
  parts.push(stones, chorus, puffs);

  const ground = new Agate(GROUND);
  addLand(kit, ground);
  addLedges(kit, ground);
  const pebbles = { count: 80, width: [8, 44], depth: DEPTH.onLand } as const;
  scatterStones(kit, new Agate(PEBBLES), new Random('twilight pebbles'), pebbles);

  parts.push(
    new Motes(
      kit,
      {
        count: 46,
        color: '#ffd9b0',
        size: [2, 5],
        opacity: [0.05, 0.5],
        drift: { x: 16, y: -3 },
        gustSpeed: 210,
        sway: 14,
        shines: true,
      },
      DEPTH.air,
    ),
    new Veils(kit, '#f0b890', 0.34),
    new Foreground(kit, { color: '#1b0d1d', isSharp: false }),
  );
  const update = (moment: Moment): void => parts.forEach((part) => part.update(moment));
  return { star: sky.star, update, stones, chorus, puffs };
}

/** Warm light on the bright side, dim blue light on the dark side. */
function dayToNight(x: number): Rgb {
  const t = Math.min(1, Math.max(0, (x - 2700) / 3000));
  const [red, green, blue] = mixColors([255, 255, 255], [74, 96, 168], t);
  return [red / 255, green / 255, blue / 255];
}

/** The sky picture is a bit larger than the view, because it moves slightly. */
const SKY = { width: 1560, height: 1000, starX: 520, starY: 470, starRadius: 106 };

function addSky({ scene, stage, pictures, isStill }: ArtKit): SkyArt {
  const picture = pictures.paintSoft(SKY.width / SKY_SCALE, SKY.height / SKY_SCALE, (context) =>
    paintSky(context, {
      seed: 'twilight',
      center: { x: SKY.starX, y: SKY.starY },
      colors: [
        '#ffbd7c', '#f58d55', '#d8614c', '#a94852', '#743458', '#482852', '#2c1f47', '#1a1638',
        '#11102a',
      ],
      reach: 1250,
      flatten: 1.35,
      rings: { width: 58, strength: 0.034 },
      wobble: 90,
    }),
  );
  const sky = stage.addPainted(
    scene.add.image(0, 0, picture).setOrigin(0).setScale(SKY_SCALE).setScrollFactor(0),
    DEPTH.sky,
  );
  const star = new Star(scene, { ...STAR_LOOKS.twilight, radius: SKY.starRadius }, isStill);
  stage.addMeasured(star.shape.setScrollFactor(0), DEPTH.skyObjects);

  return {
    star: () => ({ x: star.shape.x, y: star.shape.y, radius: SKY.starRadius }),
    update({ along }: Moment): void {
      // Walking toward the dark side makes the star sink, as it would on a real
      // planet that always shows its star the same face.
      const x = -along * (SKY.width - VIEW.width);
      const y = -270 + along * 230;
      sky.setPosition(x, y);
      star.shape.setPosition(x + SKY.starX, y + SKY.starY);
    },
  };
}

/** The stars slide this far while you walk through the whole world. */
const STARS_DRIFT = 40;

/** Darkness and stars that come up as you walk away from the light. */
function addNight({ scene, stage, pictures }: ArtKit): Living {
  const dark = pictures.paintSoft(VIEW.width / 4, VIEW.height / 4, (context) => {
    const { width, height } = context.canvas;
    const fade = context.createLinearGradient(width * 0.12, 0, width, height * 0.1);
    fade.addColorStop(0, css(rgb('#0a0c24'), 0));
    fade.addColorStop(0.45, css(rgb('#0a0c24'), 0.55));
    fade.addColorStop(1, css(rgb('#080a1e'), 0.95));
    context.fillStyle = fade;
    context.fillRect(0, 0, width, height);
  });
  const starField = { width: VIEW.width + STARS_DRIFT, height: 460 };
  const stars = pictures.paint(starField.width, starField.height, (context) =>
    paintStars(context, starField, new Random('twilight stars'), 430, (x, y) => x ** 1.5 * (1 - y * 0.85)),
  );
  const veil = stage.addPainted(
    scene.add.image(0, 0, dark).setOrigin(0).setScale(4).setScrollFactor(0),
    DEPTH.behindLand - 1,
  );
  const sparks = stage.addPainted(
    scene.add.image(0, 0, stars).setOrigin(0).setScrollFactor(0),
    DEPTH.skyObjects - 1,
  );
  return {
    update({ along }: Moment): void {
      veil.setAlpha(Phaser.Math.SmoothStep(along, 0.25, 1) * 0.8);
      sparks.setAlpha(Phaser.Math.SmoothStep(along, 0.2, 0.9)).setX(-along * STARS_DRIFT);
    },
  };
}

/** A few big stones to walk past, and two columns under the stone bridge. */
function addLandmarks(kit: ArtKit): void {
  const { terrain } = kit;
  const stone = new Agate(LANDMARK);
  const random = new Random('twilight landmarks');
  const place = (x: number, points: (y: number) => ReturnType<typeof boulder>): void =>
    addStone(kit, stone, points(terrain.groundY(x)), DEPTH.behindLand);

  place(1700, (y) => boulder(random, 1700, y, 190, 120));
  place(2230, (y) => standingStone(random, 2230, y, 60, 140, 34));
  place(3390, (y) => boulder(random, 3390, y, 150, 96));
  place(5110, (y) => boulder(random, 5110, y, 130, 76));

  for (const [x, width] of [[5462, 62], [5668, 54]] as const) {
    place(x, (y) => pillar(random, x, 808, y + 10, width));
  }
}
