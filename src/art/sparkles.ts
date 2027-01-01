import type Phaser from 'phaser';
import { makeCrystal, paintCrystal, type CrystalLook } from './crystal';
import { createGlow } from './glow';
import { DEPTH, glowDepth, type ArtKit, type Living, type Moment } from './kit';
import { Random } from './random';
import { keepBright } from './selfLit';

/** The same turquoise as the shards that lie around everywhere. */
const LOOK: CrystalLook = { deep: '#0f6d74', middle: '#38c9bd', bright: '#d6fff2', lightFrom: 'left' };
const GLOW = 0x7ff5e2;
const PICTURE = { width: 14, height: 30 };
const SHAPES = 4;
/** More than this are never in the air at once. The oldest ones are used again. */
const MOST = 48;
const FLIGHT = { seconds: [0.8, 1.35], across: 150, up: [110, 270], gravity: 110 } as const;
/** The soft light in the middle. It shines behind the explorer, or in the dark in front of it. */
const FLASH = { seconds: 1.1, size: 280, strength: 0.5 };

interface Spark {
  crystal: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Image;
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  spin: number;
  size: number;
  age: number;
  lasts: number;
}

/**
 * Small crystals that burst out of a spot and fly up, when something good has
 * happened. With less motion, there is only a soft light.
 */
export class Sparkles implements Living {
  private readonly sparks: readonly Spark[];
  private readonly flash: Phaser.GameObjects.Image;
  private flashAge = Infinity;
  private next = 0;

  constructor(private readonly kit: ArtKit) {
    const { scene, stage, pictures } = kit;
    const { width, height } = PICTURE;
    const random = new Random('sparkles');
    const shapes = Array.from({ length: SHAPES }, () => {
      const crystal = makeCrystal(random, { x: width / 2, y: height - 3 }, height - 6, 0.2, 0.1);
      return pictures.paint(width, height, (context) => paintCrystal(context, crystal, LOOK));
    });
    this.flash = stage.addPainted(createGlow(scene, GLOW).setVisible(false), glowDepth(kit, DEPTH.explorer - 1));
    this.sparks = Array.from({ length: MOST }, (_, i) => ({
      glow: stage.addPainted(createGlow(scene, GLOW).setVisible(false), DEPTH.air + 2),
      crystal: keepBright(stage.addPainted(scene.add.image(0, 0, shapes[i % SHAPES] ?? '').setVisible(false), DEPTH.air + 3)),
      x: 0,
      y: 0,
      speedX: 0,
      speedY: 0,
      spin: 0,
      size: 1,
      age: Infinity,
      lasts: 1,
    }));
  }

  /** @param count about 8 for something small, and 24 for a finished mission */
  sparkle(x: number, y: number, count: number): void {
    this.flash.setPosition(x, y);
    this.flashAge = 0;
    if (this.kit.isStill()) return;
    const { seconds, across, up } = FLIGHT;
    const between = ([least, most]: readonly [number, number]): number => least + Math.random() * (most - least);
    for (let i = 0; i < Math.min(count, MOST); i++) {
      const spark = this.sparks[this.next];
      this.next = (this.next + 1) % MOST;
      if (!spark) continue;
      // From side to side in even steps, so that no burst looks lopsided.
      const side = count < 2 ? 0 : (i / (count - 1)) * 2 - 1;
      Object.assign(spark, {
        x: x + side * 24,
        y: y - (1 - Math.abs(side)) * 22 - Math.random() * 12,
        speedX: side * across + (Math.random() - 0.5) * 50,
        speedY: -between(up) * (1 - 0.35 * Math.abs(side)),
        spin: (Math.random() - 0.5) * 7,
        size: 0.5 + Math.random() * 0.5,
        // They do not start all at once.
        age: -Math.random() * 0.2,
        lasts: between(seconds),
      });
    }
  }

  update({ seconds }: Moment): void {
    this.flashAge += seconds;
    const fade = Math.max(0, 1 - this.flashAge / FLASH.seconds);
    // It swells up quickly, and then it slowly goes out.
    const swell = Math.min(1, this.flashAge / 0.15);
    this.flash
      .setVisible(fade > 0)
      .setDisplaySize(FLASH.size, FLASH.size)
      .setAlpha(FLASH.strength * swell * fade ** 1.5);
    for (const spark of this.sparks) this.fly(spark, seconds);
  }

  private fly(spark: Spark, seconds: number): void {
    if (spark.age === Infinity) return;
    const { crystal, glow } = spark;
    spark.age += seconds;
    const t = spark.age / spark.lasts;
    const isThere = t >= 0 && t < 1;
    crystal.setVisible(isThere);
    glow.setVisible(isThere);
    if (t >= 1) spark.age = Infinity;
    if (!isThere) return;
    spark.speedX *= Math.exp(-1.6 * seconds);
    spark.speedY += FLIGHT.gravity * seconds;
    spark.x += spark.speedX * seconds;
    spark.y += spark.speedY * seconds;
    const alpha = Math.min(1, (1 - t) * 2.2);
    const size = spark.size * (1 - 0.4 * t);
    crystal
      .setPosition(spark.x, spark.y)
      .setRotation(spark.spin * spark.age)
      .setScale(size)
      .setAlpha(alpha);
    glow
      .setPosition(spark.x, spark.y)
      .setDisplaySize(54 * size, 54 * size)
      // At first they are close together, and all their light in one place would be too bright.
      .setAlpha(alpha * 0.4 * Math.min(1, spark.age / 0.35));
  }
}
