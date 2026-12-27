import type Phaser from 'phaser';
import { VIEW } from '../../config/tuning';
import { Agate, type AgateLook } from '../agate';
import { css, rgb } from '../color';
import { Decks } from '../decks';
import { HONEST } from '../honest';
import { DEPTH, type ArtKit, type Living, type Moment, type ScreenSpot, type WorldArt } from '../kit';
import { addStone } from '../land';
import { Motes } from '../motes';
import { Puffs } from '../puffs';
import { Random } from '../random';
import { addRidge, type RidgeLook } from '../ridges';
import { SingingStones, stonesOn } from '../singingStones';
import { addSky, type SkyPlan } from '../skyArt';
import { floatingStone } from '../stones';
import { blockShape } from '../water/blocks';

/**
 * HD 189733 b: only sky, in all directions. Banks of blue clouds in the distance, big
 * pieces of green glass and copper decks close by, and a dark red glow far below.
 */

const LIGHT: AgateLook['light'] = { color: '#fff2d0', x: 0.8, y: -0.6, strength: 0.6 };

/** Like old glass that the sea has polished. So it is green, and never mistaken for the sky. */
const GLASS: AgateLook = {
  seed: 'blue glass',
  layers: ['#8fe6d2', '#5fc9bd', '#c9fbe8', '#3fa8a8', '#79dccb', '#e6fff4', '#2f8f98', '#a6f0da'],
  thickness: [5, 26],
  seam: '#ffffff',
  seamGlow: 0.35,
  crust: '#f2fffa',
  crustDepth: 9,
  rim: 7,
  crumble: 0,
  deep: '#1f7f8c',
  deepAt: 420,
  waves: { height: 46, width: 300 },
  eyes: { every: 300, radius: 60, rings: 130 },
  light: LIGHT,
};

/** Splinters that float around farther away. */
const SPLINTERS: AgateLook = {
  ...GLASS,
  seed: 'blue splinters',
  layers: ['#7cc8dc', '#5cacd0', '#a4dfe8', '#4a94c4'],
  thickness: [3, 12],
  crust: '#cdeff4',
  crustDepth: 4,
  rim: 3,
  deep: '#3f7fb8',
  waves: { height: 12, width: 120 },
  eyes: undefined,
};

const CLOUDS: AgateLook = {
  ...GLASS,
  seed: 'blue clouds',
  crust: '#ffffff',
  crustDepth: 8,
  rim: 5,
  seamGlow: 0,
  eyes: undefined,
  waves: { height: 16, width: 560 },
};

/** Long stripes, because the wind pulls all clouds apart. */
const BANKS: readonly RidgeLook[] = [
  {
    closeness: 0.07,
    line: 420,
    height: 54,
    hillWidth: 620,
    steps: 0,
    billows: 22,
    stone: {
      ...CLOUDS,
      seed: 'far blue clouds',
      layers: ['#9cccf4', '#b9def9', '#86bcee', '#cfeafc'],
      thickness: [6, 20],
      seam: '#e9f7ff',
      crust: '#f4fbff',
      deep: '#6aa6e6',
      deepAt: 240,
      light: { ...LIGHT, strength: 0.42 },
    },
    wire: { strength: 0.34, spacing: 78 },
  },
  {
    closeness: 0.19,
    line: 446,
    height: 74,
    hillWidth: 540,
    steps: 0,
    billows: 34,
    stone: {
      ...CLOUDS,
      seed: 'middle blue clouds',
      layers: ['#5f9fe8', '#7ab4f0', '#4b8adc', '#94c6f6', '#4180d2'],
      thickness: [6, 24],
      seam: '#cfe8ff',
      crust: '#d6ecff',
      deep: '#2f68c4',
      deepAt: 260,
      light: { ...LIGHT, strength: 0.4 },
    },
    wire: { strength: 0.5, spacing: 72 },
  },
  {
    closeness: 0.38,
    line: 486,
    height: 86,
    hillWidth: 470,
    steps: 0,
    billows: 44,
    stone: {
      ...CLOUDS,
      seed: 'near blue clouds',
      layers: ['#2f68c8', '#3f7cda', '#2658b4', '#4f8ce4', '#204ca2'],
      thickness: [6, 26],
      seam: '#8fc0f8',
      crust: '#a4cefa',
      deep: '#173a8c',
      deepAt: 260,
      light: { ...LIGHT, strength: 0.38 },
    },
    wire: { strength: 0.7, spacing: 66 },
  },
];

/** What waits far below: clouds that glow like coals. */
const EMBERS: readonly RidgeLook[] = [
  {
    closeness: 0.14,
    line: 330,
    height: 90,
    hillWidth: 520,
    steps: 0,
    billows: 40,
    seenFrom: 980,
    stone: {
      ...CLOUDS,
      seed: 'far embers',
      layers: ['#5a4aa0', '#6c52a4', '#4a4098', '#7f5aa4'],
      thickness: [6, 22],
      seam: '#b08ac4',
      crust: '#a884cc',
      deep: '#8a4a88',
      deepAt: 240,
      light: { ...LIGHT, strength: 0.12 },
    },
    wire: { strength: 0.36, spacing: 74 },
  },
  {
    closeness: 0.36,
    line: 440,
    height: 90,
    hillWidth: 440,
    steps: 0,
    billows: 48,
    seenFrom: 980,
    stone: {
      ...CLOUDS,
      seed: 'middle embers',
      layers: ['#a04c7c', '#b85a74', '#8a4480', '#d07068'],
      thickness: [6, 24],
      seam: '#ffb48a',
      crust: '#f0a08a',
      deep: '#c8583c',
      deepAt: 200,
      light: { ...LIGHT, strength: 0.1 },
    },
    wire: { strength: 0.5, spacing: 70 },
  },
  {
    closeness: 0.62,
    line: 566,
    height: 80,
    hillWidth: 380,
    steps: 0,
    billows: 52,
    seenFrom: 980,
    stone: {
      ...CLOUDS,
      seed: 'near embers',
      layers: ['#e0683c', '#f08a44', '#c8503c', '#ffa656'],
      thickness: [5, 22],
      seam: '#ffe6a0',
      seamGlow: 0.5,
      crust: '#ffd08a',
      deep: '#ff9a3c',
      deepAt: 170,
      light: { ...LIGHT, strength: 0.08 },
    },
    wire: { strength: 0.6, spacing: 66 },
  },
];

const SKY: SkyPlan = {
  width: 1460,
  height: 1040,
  star: { x: 1036, y: 344, radius: 112 },
  look: {
    seed: 'the blue storm',
    colors: [
      '#fff6dc', '#ffeecb', '#e3ecee', '#b9dcf6', '#8cc0f2', '#5f9eea', '#3f7cda', '#2b5ec0', '#1f489f', '#16357f',
      '#102760',
    ],
    reach: 1120,
    flatten: 1.45,
    rings: { width: 62, strength: 0.055 },
    wobble: 110,
  },
  measured: ['#12307e', '#2456b8'],
  heightAt: ({ scrollY }) => -50 - scrollY * 0.24,
};

export function createBlue(kit: ArtKit): WorldArt {
  const sky = addSky(kit, SKY);
  for (const row of [BANKS, EMBERS]) row.forEach((bank, order) => addRidge(kit, bank, order));
  const heat = new Heat(kit);
  addSplinters(kit);

  const glass = new Agate(GLASS);
  const random = new Random('blue glass');
  for (const block of kit.terrain.blocks) {
    if (!block.isDeck) addStone(kit, glass, blockShape(block, random, 6), DEPTH.land);
  }
  const decks = new Decks(kit);
  const stones = new SingingStones(
    kit,
    { ...SPLINTERS, seed: 'blue singers', layers: ['#2f6fd0', '#8fd0ff', '#1f4fa8', '#d9f4ff', '#4a90e0', '#163a86'], crust: '#eafaff' },
    { seam: '#fff0a8', body: '#2a5fc0' },
    new Random('blue singers'),
    stonesOn(kit),
  );
  // All stones together make a ring around the star, like the ones that ice makes in our own sky.
  const chorus = new Halo(kit, () => sky.star());
  const puffs = new Puffs(kit, { color: '#eaf6ff', size: 46, seconds: 1.1, opacity: 0.6 });

  const parts: Living[] = [
    sky,
    chorus,
    heat,
    new Wisps(kit),
    decks,
    stones,
    puffs,
    // The finest dust of glass. It always flies to the right.
    new Motes(
      kit,
      {
        count: 64,
        color: '#dff6ff',
        size: [1.4, 4],
        opacity: [0.2, 0.85],
        drift: { x: 74, y: 7 },
        gustSpeed: 260,
        sway: 14,
        shines: true,
      },
      DEPTH.air,
    ),
  ];
  const update = (moment: Moment): void => parts.forEach((part) => part.update(moment));
  return { star: sky.star, update, stones, chorus, puffs };
}

/** Small pieces of glass behind everything else. They only show how fast you fly. */
function addSplinters(kit: ArtKit): void {
  const { terrain } = kit;
  const stone = new Agate(SPLINTERS);
  const random = new Random('blue splinters');
  for (let x = 420; x < terrain.width - 200; x += random.between(330, 620)) {
    const width = random.between(34, 84);
    const y = random.between(260, 1080);
    // None of them hides behind a deck or a big piece of glass.
    const isFree = terrain.blocks.every(
      (it) => x + width < it.x - 30 || x - width > it.x + it.width + 30 || y < it.y - 130 || y > it.y + it.height + 130,
    );
    if (isFree) addStone(kit, stone, floatingStone(random, x, y, width, width * random.between(0.7, 1.3), random.between(-14, 14)), DEPTH.behindLand);
  }
}

/** The glow from below. It says "too hot" long before the suit does. */
class Heat implements Living {
  private readonly glows: readonly Phaser.GameObjects.Image[];

  constructor(private readonly kit: ArtKit) {
    const { scene, stage, pictures, terrain } = kit;
    const hot = terrain.sky?.hot ?? terrain.height;
    const height = terrain.height - hot + 200;
    const glow = pictures.paintSoft(4, height, (context) => {
      const fade = context.createLinearGradient(0, 0, 0, height);
      for (const [at, solid] of [[0, 0], [0.28, 0.22], [0.6, 0.62], [1, 0.95]] as const) fade.addColorStop(at, css(rgb('#ff7a34'), solid));
      context.fillStyle = fade;
      context.fillRect(0, 0, 4, height);
    });
    // One layer behind the glass, and a thinner one in front of everything.
    this.glows = [DEPTH.behindLand - 2, DEPTH.air - 6].map((depth) =>
      stage.addPainted(
        scene.add.image(0, hot - 200, glow).setOrigin(0).setDisplaySize(VIEW.width, height).setScrollFactor(0, 1),
        depth,
      ),
    );
    // The heat is real, but the height where it begins is ours. So Reality View only shows a line.
    const line = pictures.paint(VIEW.width, 6, (context) => {
      context.setLineDash([4, 10]);
      context.lineCap = 'round';
      context.lineWidth = 2;
      context.strokeStyle = HONEST.edge;
      context.beginPath();
      context.moveTo(0, 3);
      context.lineTo(VIEW.width, 3);
      context.stroke();
    });
    stage.addHonest(scene.add.image(0, hot, line).setOrigin(0, 0.5).setScrollFactor(0, 1), DEPTH.behindLand - 2);
  }

  update({ time }: Moment): void {
    const beat = this.kit.isStill() ? 0.5 : 0.5 + 0.5 * Math.sin(time * 0.9);
    this.glows.forEach((glow, i) => glow.setAlpha((i === 0 ? 0.85 : 0.24) + 0.1 * beat));
  }
}

const WISP = { width: 420, height: 46 };
const WISPS = 15;
/** Every wisp comes back after this many pixels. */
const ROUND_TRIP = VIEW.width + WISP.width * 2;

/** Long, thin clouds that race over the whole sky. */
class Wisps implements Living {
  private readonly wisps: { image: Phaser.GameObjects.Image; x: number; y: number; closeness: number; pace: number }[];
  private blown = 0;

  constructor(private readonly kit: ArtKit) {
    const { scene, stage, pictures } = kit;
    const random = new Random('blue wisps');
    const names = Array.from({ length: 3 }, () => pictures.paintSoft(WISP.width, WISP.height, (context) => paintWisp(context, random)));
    this.wisps = Array.from({ length: WISPS }, (_, i) => {
      const isNear = i % 5 === 0;
      const closeness = isNear ? 1.25 : random.between(0.1, 0.7);
      return {
        image: stage.addPainted(
          scene.add
            .image(0, 0, names[i % names.length])
            .setOrigin(0, 0.5)
            .setScrollFactor(0)
            .setScale(1, 0.6 + closeness * 0.7)
            .setAlpha(isNear ? 0.26 : 0.34 + 0.3 * closeness),
          isNear ? DEPTH.air - 5 : DEPTH.far + 4,
        ),
        x: random.between(0, ROUND_TRIP),
        y: random.between(60, 900),
        closeness,
        pace: (110 + 330 * closeness) * random.between(0.8, 1.2),
      };
    });
  }

  update({ seconds, scrollX, scrollY, gust }: Moment): void {
    if (!this.kit.isStill()) this.blown += seconds * (1 + Math.max(0, gust) * 0.8);
    for (const { image, x, y, closeness, pace } of this.wisps) {
      const at = x + this.blown * pace - scrollX * closeness;
      image.setPosition((((at % ROUND_TRIP) + ROUND_TRIP) % ROUND_TRIP) - WISP.width, y - scrollY * closeness * 0.6);
    }
  }
}

function paintWisp(context: CanvasRenderingContext2D, random: Random): void {
  const { width, height } = WISP;
  context.filter = 'blur(3px)';
  for (let i = 0; i < 7; i++) {
    const long = random.between(0.35, 0.9) * width;
    const x = random.between(12, width - long - 12);
    const y = height / 2 + random.between(-11, 11);
    const light = context.createLinearGradient(x, 0, x + long, 0);
    for (const [at, solid] of [[0, 0], [0.65, random.between(0.35, 0.7)], [1, 0]] as const) light.addColorStop(at, css([255, 255, 255], solid));
    context.fillStyle = light;
    context.beginPath();
    context.ellipse(x + long / 2, y, long / 2, random.between(1.6, 4.6), 0, 0, Math.PI * 2);
    context.fill();
  }
}

const HALO = 900;

/** What the sky does once all stones sing: a rainbow closes around the star, and glass glitters in it. */
class Halo implements Living {
  strength = 0;
  private readonly rings: readonly Phaser.GameObjects.Image[];

  constructor(
    private readonly kit: ArtKit,
    private readonly star: () => ScreenSpot,
  ) {
    const { scene, stage, pictures } = kit;
    const picture = pictures.paintSoft(HALO / 2, HALO / 2, (context) => {
      const middle = HALO / 4;
      const ring = context.createRadialGradient(middle, middle, middle * 0.72, middle, middle, middle);
      const colors = ['#ff8a6a', '#ffc46a', '#fff3a0', '#b8ffb0', '#9fe8ff', '#b0b4ff', '#e0a8ff'];
      ring.addColorStop(0, css(rgb(colors[0] ?? '#ffffff'), 0));
      colors.forEach((color, i) => ring.addColorStop(0.12 + (i / (colors.length - 1)) * 0.6, css(rgb(color), 0.62)));
      ring.addColorStop(1, css(rgb('#e0a8ff'), 0));
      context.fillStyle = ring;
      context.fillRect(0, 0, HALO / 2, HALO / 2);
    });
    this.rings = [0, 1].map(() =>
      stage.addPainted(scene.add.image(0, 0, picture).setScrollFactor(0).setVisible(false), DEPTH.skyObjects + 1),
    );
  }

  update({ time }: Moment): void {
    const { x, y } = this.star();
    const isStill = this.kit.isStill();
    this.rings.forEach((ring, i) => {
      // The second ring is wider and paler, as in a real halo.
      const breath = isStill ? 0 : Math.sin(time * 0.5 + i * 2) * 0.015;
      const size = HALO * (i === 0 ? 0.62 : 1.12) * (0.86 + 0.14 * this.strength + breath);
      ring
        .setVisible(this.strength > 0.01)
        .setPosition(x, y)
        .setDisplaySize(size, size)
        .setAlpha(this.strength * (i === 0 ? 0.95 : 0.5));
    });
  }
}
