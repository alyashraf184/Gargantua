import type Phaser from 'phaser';
import { createGlow } from './glow';
import { DEPTH, type ArtKit, type Living, type Moment } from './kit';

const SPARKS = 18;
const PER_HIT = 6;
const SPARK = { seconds: 0.42, across: 170, up: 150, gravity: 620, size: 13 };
/** Where the tool hits, seen from between the boots. */
const TOOL = { x: 27, y: 17 };
const WARM = 0xffd08a;

interface Spark {
  light: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
}

/** Small warm sparks, each time the tool hits a machine. */
export class Handwork implements Living {
  private readonly sparks: readonly Spark[];
  private readonly flash: Phaser.GameObjects.Image;
  private flashed = Infinity;
  private next = 0;

  constructor(private readonly kit: ArtKit) {
    const { scene, stage } = kit;
    const add = (color: number): Phaser.GameObjects.Image =>
      stage.addPainted(createGlow(scene, color).setVisible(false), DEPTH.air);
    this.flash = add(WARM);
    this.sparks = Array.from({ length: SPARKS }, (_, i) => ({
      light: add(i % 3 === 0 ? 0xffffff : WARM),
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      age: Infinity,
    }));
  }

  update({ seconds, hands, explorer: { x, y, facing = 1 } }: Moment): void {
    if (hands?.hasHit) this.strike(x + facing * TOOL.x, y - TOOL.y, facing);
    this.flashed += seconds;
    const glow = Math.max(0, 1 - this.flashed / 0.2);
    this.flash.setVisible(glow > 0).setDisplaySize(54, 54).setAlpha(glow * 0.6);
    for (const spark of this.sparks) {
      spark.age += seconds;
      const left = 1 - spark.age / SPARK.seconds;
      if (left <= 0) {
        spark.light.setVisible(false);
        continue;
      }
      spark.vy += SPARK.gravity * seconds;
      spark.x += spark.vx * seconds;
      spark.y += spark.vy * seconds;
      const size = SPARK.size * (0.4 + 0.6 * left);
      spark.light.setVisible(true).setPosition(spark.x, spark.y).setDisplaySize(size, size).setAlpha(left);
    }
  }

  private strike(x: number, y: number, facing: -1 | 1): void {
    this.flashed = 0;
    this.flash.setPosition(x, y);
    // With less motion, only the soft light is left.
    if (this.kit.isStill()) return;
    for (let i = 0; i < PER_HIT; i++) {
      const spark = this.sparks[this.next];
      this.next = (this.next + 1) % SPARKS;
      // Most of them jump back, away from the machine.
      const vx = (Math.random() * 1.4 - 1) * SPARK.across * facing;
      Object.assign(spark, { x, y, vx, vy: -SPARK.up * (0.4 + Math.random() * 0.8), age: 0 });
    }
  }
}
