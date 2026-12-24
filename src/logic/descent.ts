import { LANDING } from '../config/tuning';
import { FixedClock } from './fixedClock';
import {
  judgeTouchdown,
  startDescent,
  stepLander,
  type DescentOptions,
  type Lander,
  type LanderControls,
  type Touchdown,
} from './lander';

/** One trip from the sky to the ground, run in small, equal ticks. */
export class Descent {
  readonly lander: Lander;
  /** Filled in at the moment the feet touch the ground. */
  touchdown: Touchdown | null = null;

  private readonly clock = new FixedClock(LANDING.ticksPerSecond);
  private before: Lander;

  constructor(private readonly options: DescentOptions) {
    this.lander = startDescent(options);
    this.before = { ...this.lander };
  }

  /** @param steer is asked before every tick what the pilot wants to do. */
  advance(seconds: number, steer: (lander: Lander) => LanderControls): void {
    for (let ticks = this.clock.advance(seconds); ticks > 0 && !this.touchdown; ticks--) {
      this.before = { ...this.lander };
      stepLander(this.lander, steer(this.lander), this.options.relativeGravity, this.clock.tick);
      if (this.lander.height <= 0) this.touchdown = judgeTouchdown(this.lander);
    }
  }

  /** After a good landing the ship slides to a stop and stands up straight. */
  settle(seconds: number): void {
    const { lander } = this;
    lander.x += lander.vx * seconds;
    lander.vx *= Math.exp(-6 * seconds);
    lander.tilt *= Math.exp(-9 * seconds);
  }

  /** Where to draw the ship: between the last two ticks, so it moves smoothly. */
  get pose(): { x: number; height: number; tilt: number } {
    const { before, lander } = this;
    const blend = this.touchdown ? 1 : this.clock.blend;
    const mix = (from: number, to: number): number => from + (to - from) * blend;
    return {
      x: mix(before.x, lander.x),
      height: mix(before.height, lander.height),
      tilt: mix(before.tilt, lander.tilt),
    };
  }
}
