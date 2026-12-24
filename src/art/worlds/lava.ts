import Phaser from 'phaser';
import { CAMERA, MOVE, VIEW } from '../../config/tuning';
import { relativeGravity } from '../../logic/gravity';
import { HeatFilter } from '../../surface/heatFilter';
import { Agate, type AgateLook } from '../agate';
import { css, rgb } from '../color';
import { Foreground } from '../foreground';
import { addTagged } from '../honest';
import { DEPTH, type ArtKit, type Living, type Moment, type SkyArt, type WorldArt } from '../kit';
import { addLand, addLedges, addStone } from '../land';
import { Motes } from '../motes';
import { Puffs } from '../puffs';
import { Random } from '../random';
import { addRidge, type RidgeLook } from '../ridges';
import { addShelters } from '../shelters';
import { SingingStones } from '../singingStones';
import { paintSky, SKY_SCALE } from '../sky';
import { Star } from '../star';
import { STAR_LOOKS } from '../starLooks';
import { boulder, pillar, scatterStones } from '../stones';
import { LavaDrops } from '../weather';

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

/** The sky picture is a bit larger than the view, because it moves slightly. */
const SKY = { width: 1440, height: 800, starX: 1000, starY: 70, starRadius: 290 };

export function createLava(kit: ArtKit): WorldArt {
  const sky = addSky(kit);
  const parts: Living[] = [sky, addPools(kit), addHeat(kit)];
  RIDGES.forEach((ridge, order) => addRidge(kit, ridge, order));

  const ground = new Agate(GROUND);
  const slabs = new Agate(SLABS);
  addSlabs(kit, slabs);
  const stones = new SingingStones(
    kit,
    ROCKS,
    { seam: '#ffe08a', body: '#99400f' },
    new Random('furnace singers'),
  );
  addShelters(kit, { roof: slabs, inside: new Agate(ALCOVES) }, LIGHT, new Random('furnace shelters'));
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
  return { star: sky.star, update, stones, chorus, puffs };
}

function addSky({ scene, stage, pictures, isStill }: ArtKit): SkyArt {
  const picture = pictures.paintSoft(SKY.width / SKY_SCALE, SKY.height / SKY_SCALE, (context) =>
    paintSky(context, {
      seed: 'furnace',
      center: { x: SKY.starX, y: SKY.starY },
      colors: [
        '#ffe9c4', '#ffd092', '#f8a95c', '#da7a3e', '#a65233', '#70352b', '#462326', '#2b171e',
      ],
      reach: 1200,
      flatten: 1.05,
      rings: { width: 64, strength: 0.036 },
      wobble: 100,
    }),
  );
  const backdrop = stage.addPainted(
    scene.add.image(0, 0, picture).setOrigin(0).setScale(SKY_SCALE).setScrollFactor(0),
    DEPTH.sky,
  );
  const star = new Star(scene, { ...STAR_LOOKS.lava, radius: SKY.starRadius }, isStill);
  stage.addMeasured(star.shape.setScrollFactor(0), DEPTH.skyObjects);

  return {
    star: () => ({ x: star.shape.x, y: star.shape.y, radius: SKY.starRadius }),
    update({ along }: Moment): void {
      const x = -along * (SKY.width - VIEW.width);
      backdrop.setX(x);
      star.shape.setPosition(x + SKY.starX, SKY.starY);
    },
  };
}

/** Lava at the bottom of the cracks, and its light on the air above. */
function addPools(kit: ArtKit): Living {
  const { scene, stage, pictures, planet, terrain } = kit;
  const halo = pictures.paint(256, 256, (context) => {
    const light = context.createRadialGradient(128, 128, 0, 128, 128, 128);
    light.addColorStop(0, css(rgb('#ffb44a'), 0.85));
    light.addColorStop(0.35, css(rgb('#ff7a26'), 0.35));
    light.addColorStop(1, css(rgb('#ff5a14'), 0));
    context.fillStyle = light;
    context.fillRect(0, 0, 256, 256);
  });
  const halos = planet.layout.pools.map(({ from, to, y }) => {
    // Wider than the crack, so no gap shows next to its crumbled walls.
    const width = to - from + 16;
    const height = terrain.groundY((from + to) / 2) - y + 12;
    const surface = new Path2D();
    surface.rect(1, 3, width - 2, height - 4);
    addTagged(kit, {
      tag: 'imagined',
      x: from - 8,
      y: y - 3,
      width,
      height,
      depth: DEPTH.land - 1,
      outline: surface,
      draw: (context) => {
        const melt = context.createLinearGradient(0, 0, 0, height);
        melt.addColorStop(0, '#fff6b8');
        melt.addColorStop(0.18, '#ffc94e');
        melt.addColorStop(0.6, '#ff8426');
        melt.addColorStop(1, '#c93c10');
        context.fillStyle = melt;
        context.fill(surface);
      },
    });
    return stage.addPainted(
      scene.add
        .image((from + to) / 2, y - 6, halo)
        .setDisplaySize((to - from) * 4.2, 210)
        .setBlendMode(Phaser.BlendModes.ADD),
      DEPTH.targets + 1,
    );
  });
  return {
    update({ time }: Moment): void {
      halos.forEach((image, i) => {
        const breath = kit.isStill() ? 0 : Math.sin(time * 1.6 + i * 1.3) + Math.sin(time * 3.7 + i);
        image.setAlpha(0.62 + breath * 0.07);
      });
    },
  };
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
