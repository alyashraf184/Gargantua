import type Phaser from 'phaser';
import { createGlow } from '../../art/glow';
import { createShip, type Ship } from '../../art/ship';
import { VIEW } from '../../config/tuning';
import { between, ramp } from '../../logic/ease';
import type { Point } from '../../logic/lens';

/** Where her light blinks, compared with the size of the dark circle. It is in front of the dark. */
const FAR = { x: 0.52, y: -0.22 };
/** When her light can be seen for the first time, in seconds of the flight. */
const SEEN = { from: 58, until: 62 };
/** Seconds between two blinks. Slow and soft, because nothing in this game flashes. */
const BLINK_SECONDS = 2.4;
const SCALE = { far: 0.05, near: 0.44 };
/** Next to your own ship. The y of a ship is the ground between its feet. */
const NEAR: Point = { x: VIEW.width / 2 + 46, y: 552 };
/** From the feet of the ship to its middle. */
const MIDDLE = 27;

/** The ship of Lima: first only a light, then a ship next to yours, and at last only lines. */
export class HerShip {
  private readonly light: Phaser.GameObjects.Image;
  private readonly painted: Ship;
  private readonly wire: Ship;
  private far: Point = { x: VIEW.width / 2, y: VIEW.height / 2 };

  constructor(scene: Phaser.Scene, isStill: () => boolean) {
    this.light = scene.add.existing(createGlow(scene, 0xffc766)).setDisplaySize(84, 84).setAlpha(0);
    const make = (style: 'painted' | 'wire'): Ship =>
      createShip(scene, { style, calm: isStill }).setLegs(0).setPilot(true).setAlpha(0);
    this.painted = make('painted');
    this.wire = make('wire');
    this.comeCloser(0);
    // Nobody can see her light before it is time.
    this.light.setAlpha(0);
  }

  /** During the flight there is only a light that blinks. */
  blink(center: Point, darkRadius: number, seconds: number, isStill: boolean): void {
    this.far = { x: center.x + FAR.x * darkRadius, y: center.y + FAR.y * darkRadius };
    const wave = isStill ? 0.8 : 0.5 - 0.5 * Math.cos((seconds / BLINK_SECONDS) * Math.PI * 2);
    this.light.setPosition(this.far.x, this.far.y).setAlpha(ramp(seconds, SEEN.from, SEEN.until) * wave);
  }

  /** From 0, far away, to 1, right next to you. */
  comeCloser(share: number): void {
    const { far } = this;
    const scale = between(SCALE.far, SCALE.near, share);
    // She comes in a soft curve, not in a straight line.
    const bow = Math.sin(share * Math.PI) * 60;
    this.place(between(far.x, NEAR.x, share) + bow, between(far.y, NEAR.y, share), scale);
    this.painted.setAlpha(ramp(share, 0, 0.12)).setFlame(share > 0 && share < 1 ? 0.6 : 0);
    this.light.setPosition(this.painted.x, this.painted.y - MIDDLE).setAlpha(0.9 * (1 - ramp(share, 0.1, 0.6)));
  }

  /** 0 hides it. Nobody can see a ship from the inside. */
  show(light: number): void {
    this.painted.setAlpha(light);
  }

  /** Both ships go up and down together. */
  lower(by: number): void {
    this.place(NEAR.x, NEAR.y + by, SCALE.near);
  }

  /** In Reality View there are only lines left of her, because we made her up. */
  showLines(strength: number): void {
    this.painted.setAlpha(1 - strength);
    this.wire.setAlpha(strength);
  }

  /** And then the lines go, too. */
  fadeLines(strength: number): void {
    this.painted.setAlpha(0);
    this.wire.setAlpha(strength);
  }

  private place(x: number, y: number, scale: number): void {
    for (const ship of [this.painted, this.wire]) ship.setPosition(x, y).setScale(scale);
  }
}
