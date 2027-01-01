import type Phaser from 'phaser';
import { BODY, METEORS } from '../../config/adventureTuning';
import { clamp01, ramp } from '../../logic/ease';
import type { Meteors } from '../../logic/adventure/meteors';
import { createGlow } from '../glow';
import { DEPTH, type ArtKit, type Living, type Moment } from '../kit';

const TURQUOISE = 0x63f0dc;
const PALE = 0xd8fff6;
const FULL_TURN = Math.PI * 2;
/** The path around the explorer. It is flat, as if you looked at it from the side. */
const PATH = { width: 46, height: 13, secondsPerTurn: 3.6 };
/** In this order, a few lights are always spread out nicely. */
const PLACES = [0, 4, 2, 6, 1, 5, 3, 7] as const;
/** From the shard to its place on the path. */
const JOINS = 0.55;
/** When the rain is over, they rise one after the other. */
const RISE = { seconds: 2.8, apart: 0.14, high: 420, wide: 34 };
/** The soft ring of light around a catch. */
const RING = { seconds: 0.95, from: 70, to: 300, grows: 18 };

interface Light {
  glow: Phaser.GameObjects.Image;
  core: Phaser.GameObjects.Image;
  /** Seconds since the catch. */
  age: number;
}

/**
 * Every shard that was caught in this rain leaves a little light that circles
 * around the explorer. So everybody can see how many it were, without a number.
 * When the rain is over, the lights go back up to where they came from.
 */
export class CaughtLights implements Living {
  private readonly lights: readonly Light[];
  private readonly ring: Phaser.GameObjects.Image;
  private ringAge: number = Infinity;
  /** How many were caught when we last looked, and how many of them have a light. */
  private counted = 0;
  private shown = 0;
  /** Seconds since they left, and the place they left from. */
  private leaving: { age: number; x: number; y: number } | undefined;

  constructor(
    private readonly kit: ArtKit,
    private readonly meteors: Meteors,
  ) {
    const { scene, stage } = kit;
    const add = (color: number, depth: number): Phaser.GameObjects.Image =>
      stage.addPainted(createGlow(scene, color).setVisible(false), depth);
    this.ring = add(TURQUOISE, DEPTH.explorer - 1);
    this.lights = PLACES.map(() => ({ glow: add(TURQUOISE, DEPTH.explorer + 3), core: add(PALE, DEPTH.explorer + 4), age: 0 }));
  }

  update({ seconds, time, explorer }: Moment): void {
    const { meteors } = this;
    const middle = { x: explorer.x, y: explorer.y - BODY.height / 2 };
    // A new rain begins with empty hands.
    if (meteors.caught < this.counted) this.shown = 0;
    if (meteors.caught > this.counted) {
      this.ringAge = 0;
      this.leaving = undefined;
      const light = this.lights[this.shown];
      if (light) {
        light.age = 0;
        this.shown++;
      }
    }
    this.counted = meteors.caught;
    const isOver = !meteors.isRaining && meteors.flying.length === 0;
    if (isOver && this.shown > 0) this.leaving ??= { age: 0, ...middle };
    if (this.leaving) this.leaving.age += seconds;
    this.lights.forEach((light, i) => {
      light.age += seconds;
      this.place(light, i, time, this.leaving ?? middle);
    });
    this.openRing(seconds, middle);
  }

  private place({ glow, core, age }: Light, i: number, time: number, middle: { x: number; y: number }): void {
    const isStill = this.kit.isStill();
    const gone = this.leaving ? clamp01((this.leaving.age - i * RISE.apart) / RISE.seconds) : 0;
    const isThere = i < this.shown && gone < 1;
    glow.setVisible(isThere);
    core.setVisible(isThere);
    if (!isThere) return;
    const angle = (PLACES[i]! / PLACES.length + (isStill ? 0 : time / PATH.secondsPerTurn)) * FULL_TURN;
    // It starts at the explorer, and swings out to its path.
    const joined = ramp(age, 0, JOINS);
    // With less motion, the lights just fade away where they are.
    const high = isStill ? 0 : RISE.high * gone ** 1.7;
    const width = PATH.width * (0.35 + 0.65 * joined) + RISE.wide * gone * (isStill ? 0 : 1);
    const x = middle.x + Math.cos(angle) * width;
    const y = middle.y + Math.sin(angle) * PATH.height - high;
    // On the far side of the path, it is a bit smaller and darker.
    const near = 0.72 + 0.28 * Math.sin(angle);
    const alpha = near * joined * (1 - gone) ** 0.8;
    glow.setPosition(x, y).setDisplaySize(46 * near, 46 * near).setAlpha(alpha * 0.8);
    core.setPosition(x, y).setDisplaySize(17 * near, 17 * near).setAlpha(alpha);
  }

  /** The more there are, the wider it opens. It is soft on purpose: nothing here may flash. */
  private openRing(seconds: number, { x, y }: { x: number; y: number }): void {
    this.ringAge += seconds;
    const t = this.ringAge / RING.seconds;
    this.ring.setVisible(t < 1);
    if (t >= 1) return;
    const size = RING.from + (RING.to + RING.grows * Math.min(this.shown, METEORS.highest) - RING.from) * (1 - (1 - t) ** 3);
    this.ring.setPosition(x, y).setDisplaySize(size, size).setAlpha(0.95 * ramp(t, 0, 0.16) * (1 - t) ** 1.2);
  }
}
