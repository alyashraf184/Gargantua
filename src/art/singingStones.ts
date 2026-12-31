import Phaser from 'phaser';
import { STONES } from '../config/tuning';
import type { SingingStone } from '../data/types';
import { canSee } from '../view';
import { Agate, type AgateLook } from './agate';
import { css, rgb } from './color';
import { areaAround } from './field';
import { createGlow } from './glow';
import { DEPTH, type ArtKit, type Living, type Moment, type PictureKit } from './kit';
import { addStone, paintStone } from './land';
import type { Random } from './random';
import { standingStone } from './stones';

/** The light climbs in this many steps. Each one melts into the next. */
const BANDS = 10;
const SPARKS = 5;
/** Rings of light that can be on their way at the same time. */
const WAVES = 3;
const WAVE_SECONDS = 2.6;
/** In seconds. Nothing of the last song is left after this time. */
const LONG_AGO = 1000;
/** The light shines this far over the edge of the stone. */
const SPILL = 44;
/** From this far away, a sleeping stone begins to breathe a little. */
const NOTICE = 340;

/** One stone and everything that lights up on it. */
interface Singer {
  stone: SingingStone;
  footY: number;
  bands: readonly Phaser.GameObjects.Image[];
  halo: Phaser.GameObjects.Image;
  sparks: readonly Phaser.GameObjects.Image[];
  isAwake: boolean;
  /** 0 is asleep. The light has climbed to the top at 1. */
  rise: number;
  /** Seconds since it last sang. Never Infinity, because this goes into a wave. */
  sangAgo: number;
}

/** What the light of the stones looks like on one planet. */
export interface SongLight {
  /** The bright lines between the layers of the stone. */
  seam: string;
  /** A little light in the stone itself. */
  body: string;
}

/** Where the stones are, and what shape they have. */
export interface StonePlaces {
  stones: readonly SingingStone[];
  /** Height of the lowest point of a stone. */
  footOf: (stone: SingingStone) => number;
  shape: typeof standingStone;
}

/** The stones that stand on the ground of a planet. */
export const stonesOn = ({ planet, terrain }: ArtKit): StonePlaces => ({
  stones: planet.layout.stones,
  footOf: ({ x }) => terrain.groundY(x),
  shape: standingStone,
});

/**
 * The tall stones that sing. Asleep, they are just rocks. Touch one, and light
 * climbs up through its layers.
 */
export class SingingStones implements Living {
  private readonly singers: readonly Singer[];
  private readonly waves: { image: Phaser.GameObjects.Image; age: number }[];
  /** Stops growing while the player wants less motion. */
  private time = 0;
  /** In the dark, all of them shine a bit more. */
  private dusk = 0;

  constructor(
    private readonly kit: PictureKit,
    look: AgateLook,
    light: SongLight,
    random: Random,
    private readonly places: StonePlaces,
  ) {
    const stone = new Agate(look);
    const glow = new Agate(glowingInside(look, light));
    const color = Phaser.Display.Color.HexStringToColor(light.seam).color;
    this.singers = places.stones.map((it) => this.addSinger(it, stone, glow, color, random));

    const picture = kit.pictures.paint(256, 256, (context) => paintRing(context, light.seam));
    this.waves = Array.from({ length: WAVES }, () => ({
      image: this.light(kit.scene.add.image(0, 0, picture), DEPTH.targets - 10),
      age: Infinity,
    }));
  }

  /** Shows a stone the way a save remembers it: already full of light. */
  setAwake(index: number): void {
    const singer = this.singers[index];
    singer.isAwake = true;
    singer.rise = 1;
  }

  /** Lets a stone light up. The first time, the light climbs from its foot. */
  sing(index: number): void {
    const singer = this.singers[index];
    singer.isAwake = true;
    singer.sangAgo = 0;
    if (this.kit.isStill()) return;
    const wave = this.waves.reduce((oldest, it) => (it.age > oldest.age ? it : oldest));
    const { x, height } = singer.stone;
    wave.age = 0;
    wave.image.setPosition(x, singer.footY - height * 0.5);
  }

  update(moment: Pick<Moment, 'seconds' | 'scrollX' | 'explorer'> & Partial<Pick<Moment, 'back' | 'dusk'>>): void {
    const { seconds, explorer, dusk = 0 } = moment;
    this.dusk = dusk;
    const isStill = this.kit.isStill();
    if (!isStill) this.time += seconds;
    for (const singer of this.singers) {
      const { stone } = singer;
      singer.sangAgo += seconds;
      if (singer.isAwake) singer.rise = Math.min(1, singer.rise + seconds / STONES.riseSeconds);
      const isInView = canSee(moment, stone.x, 260);
      const closeness = Math.max(0, 1 - Math.abs(stone.x - explorer.x) / NOTICE);
      if (isInView) this.shine(singer, closeness);
      for (const image of [singer.halo, ...singer.bands, ...singer.sparks]) image.setVisible(isInView);
    }
    for (const wave of this.waves) {
      wave.age += seconds;
      const t = Math.min(1, wave.age / WAVE_SECONDS);
      wave.image.setVisible(t < 1);
      wave.image.setScale(0.5 + 5.5 * (1 - (1 - t) ** 2.4)).setAlpha(0.6 * (1 - t) ** 1.6);
    }
  }

  private shine(singer: Singer, closeness: number): void {
    const { bands, halo, sparks, stone, footY } = singer;
    const edges = Array.from({ length: BANDS + 1 }, (_, i) => this.brightnessAt(singer, i / BANDS, closeness));
    bands.forEach((band, i) => band.setAlpha(edges[i + 1], edges[i + 1], edges[i], edges[i]));
    const average = edges.reduce((sum, value) => sum + value, 0) / edges.length;
    halo.setAlpha(average * 0.75);
    sparks.forEach((spark, i) => {
      const t = (this.time * (0.09 + i * 0.013) + i / SPARKS) % 1;
      const sway = Math.sin(this.time * 0.8 + i * 2.1) * 12;
      spark.setPosition(
        stone.x + stone.lean * t + (i / (SPARKS - 1) - 0.5) * stone.width + sway,
        footY - stone.height * 1.35 * t,
      );
      spark.setAlpha(Math.sin(t * Math.PI) * average * 0.9);
    });
  }

  /** @param height 0 is the foot of the stone and 1 is its top. */
  private brightnessAt({ isAwake, rise, sangAgo }: Singer, height: number, closeness: number): number {
    // Asleep: something moves deep down when you come closer.
    const dream = Math.max(0.3 * closeness, 0.34 * this.dusk) * Math.max(0, 1 - height * 2.6) * (0.6 + 0.4 * Math.sin(this.time * 2));
    if (!isAwake) return dream;
    const climbed = smooth((rise * 1.35 - height) / 0.35);
    const breath = 0.6 + 0.25 * this.dusk + 0.12 * Math.sin(this.time * 0.9 - height * 2.5);
    const ringing = Math.exp(-sangAgo / (STONES.ringSeconds / 2.6));
    const ripple = this.kit.isStill() ? 0 : Math.sin(sangAgo * 11 - height * 7);
    const pulse = ringing * (0.4 + 0.2 * ripple);
    return Math.min(1, climbed * (breath + pulse));
  }

  private addSinger(
    stone: SingingStone,
    look: Agate,
    glow: Agate,
    color: number,
    random: Random,
  ): Singer {
    const { kit, places } = this;
    const { scene, pictures } = kit;
    const footY = places.footOf(stone);
    const points = places.shape(random, stone.x, footY, stone.width, stone.height, stone.lean);
    addStone(kit, look, points, DEPTH.behindLand);

    const area = areaAround(points, SPILL);
    const paintLight = paintStone(glow, points, area);
    const picture = pictures.paint(area.width, area.height, (context) => {
      paintLight(context);
      addBloom(context);
    });
    const bandHeight = area.height / BANDS;
    const bands = Array.from({ length: BANDS }, (_, i) =>
      this.light(scene.add.image(area.x, area.y, picture), DEPTH.behindLand + 1)
        .setOrigin(0)
        // At an alpha of 0 Phaser skips a picture. Setting single corners later
        // does not wake it up again, so it starts awake.
        .setAlpha(1)
        // The first band is at the foot, so they are counted from below.
        .setCrop(0, area.height - (i + 1) * bandHeight, area.width, bandHeight),
    );
    const halo = this.light(
      createGlow(scene, color, stone.x + stone.lean / 2, footY - stone.height * 0.5),
      DEPTH.behindLand - 0.5,
    ).setDisplaySize(stone.width * 4.6, stone.height * 2);
    const sparks = Array.from({ length: SPARKS }, () =>
      this.light(createGlow(scene, color), DEPTH.behindLand + 2).setDisplaySize(17, 17),
    );
    return { stone, footY, bands, halo, sparks, isAwake: false, rise: 0, sangAgo: LONG_AGO };
  }

  /** Light is our invention, so it disappears in Reality View. */
  private light(image: Phaser.GameObjects.Image, depth: number): Phaser.GameObjects.Image {
    return this.kit.stage.addPainted(image.setBlendMode(Phaser.BlendModes.ADD).setAlpha(0), depth);
  }
}

/** The same layers in the same places, but black where no light shall be. */
function glowingInside(look: AgateLook, { seam, body }: SongLight): AgateLook {
  return {
    ...look,
    layers: ['#000000', body, '#000000', '#000000', body],
    seam,
    seamGlow: 1,
    crustDepth: 0,
    rim: 0,
    deep: '#000000',
    light: { ...look.light, strength: 0 },
  };
}

/**
 * Bright things in a photo seem to shine over their own edges. To get that, the
 * picture is shrunk and stretched again, which blurs it, and then added on top.
 */
function addBloom(context: CanvasRenderingContext2D): void {
  const { width, height } = context.canvas;
  const sharpness = context.getTransform().a;
  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.globalCompositeOperation = 'lighter';
  context.imageSmoothingQuality = 'high';
  for (const { shrink, strength } of [{ shrink: 5, strength: 0.8 }, { shrink: 18, strength: 1 }]) {
    const small = document.createElement('canvas');
    small.width = Math.ceil(width / (shrink * sharpness));
    small.height = Math.ceil(height / (shrink * sharpness));
    small.getContext('2d')?.drawImage(context.canvas, 0, 0, small.width, small.height);
    context.globalAlpha = strength;
    context.drawImage(small, 0, 0, width, height);
  }
  context.restore();
}

function paintRing(context: CanvasRenderingContext2D, color: string): void {
  const ring = context.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [at, solid] of [[0.55, 0], [0.86, 0.16], [0.94, 0.7], [0.97, 0.7], [1, 0]] as const) {
    ring.addColorStop(at, css(rgb(color), solid));
  }
  context.fillStyle = ring;
  context.fillRect(0, 0, 256, 256);
}

function smooth(value: number): number {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}
