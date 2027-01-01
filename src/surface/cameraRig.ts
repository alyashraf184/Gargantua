import { CAMERA, MOVE, REST, VIEW, WIDE_VIEW } from '../config/tuning';
import { aim, aimFromAfar, type Viewpoint } from '../view';

type Camera = Phaser.Cameras.Scene2D.Camera;

/** Moves one or more cameras together, so the view glides after the player. */
export class CameraRig implements Viewpoint {
  /** How far the view has stepped back, for a big moment. See logic/wideView.ts. */
  back = 0;
  /** How far it looks up to the sky meanwhile, from 0 to 1. */
  up = 0;
  /** Somebody walks around with a camera. See logic/photoLens.ts. */
  lens: { x: number; y: number; zoom: number } | undefined;
  private x: number;
  private y: number;
  private ahead = 0;
  /** 0 is the usual view. 1 is closer and a little higher, for a quiet moment. */
  private calm = 0;
  /** A landing pushes the view down a bit, and a soft spring brings it back. */
  private dip = 0;
  private dipSpeed = 0;
  /** The way down from the sky after an arrival. */
  private arrival = { height: 0, seconds: 1, age: 1 };

  constructor(
    private readonly cameras: readonly Camera[],
    private readonly world: { width: number; height: number },
    start: { x: number; y: number },
  ) {
    this.x = start.x;
    this.y = start.y;
    this.place();
  }

  /** How much more than usual fits into the picture. 0 is the usual view, and 0.5 shows half as much on top. */
  get wide(): number {
    return this.back + Math.max(0, 1 / (this.lens?.zoom ?? 1) - 1);
  }

  /** Top left corner of what is on screen. */
  get scrollX(): number {
    // A wide view shows more on both sides, and nobody should see the end of the world.
    const more = (VIEW.width / 2) * this.wide;
    const { x = 0 } = this.lens ?? {};
    return clamp(this.x + this.ahead + x - VIEW.width / 2, more, this.world.width - VIEW.width - more);
  }

  get scrollY(): number {
    const lowest = this.world.height - VIEW.height - (VIEW.height / 2) * this.wide;
    const usual = clamp(this.y - CAMERA.feetLine + (this.lens?.y ?? 0), 0, lowest);
    const { height, seconds, age } = this.arrival;
    // Fast at first and then slower and slower, like something that lands.
    const above = height * (1 - Math.min(1, age / seconds)) ** 3;
    return Math.min(lowest, usual - above - this.calm * REST.lookUp - this.up * WIDE_VIEW.lookUp + this.dip);
  }

  /** How big the world looks. 1 is the usual view, and below that it is farther away. */
  get zoom(): number {
    return ((1 + (REST.zoom - 1) * this.calm) * Math.max(1, this.lens?.zoom ?? 1)) / (1 + this.wide);
  }

  /** Begins high above the ground and glides down. */
  arriveFrom(height: number, seconds: number): void {
    this.arrival = { height, seconds, age: 0 };
    this.place();
  }

  /** @param strength 1 is the hardest possible landing. */
  bump(strength: number): void {
    this.dipSpeed += strength * CAMERA.dip;
  }

  /** @param calm 0 is the usual view, 1 is the view for a quiet moment. */
  setCalm(calm: number): void {
    this.calm = calm;
  }

  /** @param fallSpeed how fast the explorer comes down, in pixels per second */
  follow(target: { x: number; y: number }, walking: -1 | 0 | 1, fallSpeed: number, seconds: number): void {
    // This formula closes the same share of the gap per second at any frame rate.
    const shareX = 1 - Math.exp(-CAMERA.followX * seconds);
    // After a deep fall, the view has to hurry. Otherwise, nobody sees where they land.
    const hurry = clamp((fallSpeed - MOVE.takeoffSpeed) / CAMERA.fastFall, 0, 1);
    const followY = CAMERA.followY + (CAMERA.followFall - CAMERA.followY) * hurry;
    const shareY = 1 - Math.exp(-followY * seconds);
    this.x += (target.x - this.x) * shareX;
    this.y += (target.y - this.y) * shareY;
    this.ahead += (walking * CAMERA.lookAhead - this.ahead) * shareX * 0.4;
    this.arrival.age += seconds;
    // Small steps keep the spring calm, even if one frame takes very long.
    for (let left = Math.min(seconds, 0.1); left > 0; left -= 1 / 120) {
      const step = Math.min(left, 1 / 120);
      this.dipSpeed += (-CAMERA.dipSpring * this.dip - CAMERA.dipBrake * this.dipSpeed) * step;
      this.dip += this.dipSpeed * step;
    }
    this.place();
  }

  /** Move straight to a spot, without gliding. */
  jumpTo(target: { x: number; y: number }): void {
    this.x = target.x;
    this.y = target.y;
    this.ahead = 0;
    this.place();
  }

  private place(): void {
    // Somebody who rests is still a bit closer when the view opens up.
    for (const camera of this.cameras) {
      const point = this.wide > 0 ? aimFromAfar : aim;
      point(camera, this.scrollX, this.scrollY, this.zoom);
    }
  }
}

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}
