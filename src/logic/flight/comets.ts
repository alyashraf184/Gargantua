import { COMET } from '../../config/flightTuning';
import type { Point } from '../lens';
import type { CometPlan } from './course';
import { gapTo } from './shipShape';

/** One comet. Its place is on the screen, because it is much faster than everything else. */
export interface Comet extends Point {
  /** Seconds since its warning began. */
  age: number;
  hasStarted: boolean;
}

/** It starts and ends this far outside of the picture. */
const START_X = 1340;
const END_X = -160;

/** Comets: a line across the screen first, and then something very fast. */
export class Comets {
  flying: Comet[] = [];
  /** Number of the next one. */
  private next = 0;

  constructor(private readonly plans: readonly CometPlan[]) {}

  /**
   * @param lead how far the view is ahead of the ship. They always begin outside of the picture
   * @returns what happened to them just now
   */
  step(seconds: number, distance: number, ship: Point, lead = 0): ('warns' | 'starts')[] {
    const news: ('warns' | 'starts')[] = [];
    while (this.next < this.plans.length && this.plans[this.next].at <= distance) {
      this.next++;
      this.flying.push({ x: START_X + lead, y: ship.y, age: 0, hasStarted: false });
      news.push('warns');
    }
    for (const comet of this.flying) {
      comet.age += seconds;
      if (comet.age < COMET.aimSeconds) comet.y = ship.y;
      if (comet.age < COMET.warningSeconds) continue;
      if (!comet.hasStarted) {
        news.push('starts');
        // Somebody may have become faster since the warning.
        comet.x = Math.max(comet.x, START_X + lead);
      }
      comet.hasStarted = true;
      comet.x -= COMET.speed * seconds;
    }
    this.flying = this.flying.filter(({ x }) => x > END_X);
    return news;
  }

  isTouching(ship: Point): boolean {
    return this.flying.some(({ x, y, hasStarted }) => hasStarted && gapTo(ship, x, y, COMET.radius) < 0);
  }

  /** Only the ones that come after this place are still on their way. */
  reset(distance: number): void {
    this.flying = [];
    this.next = this.plans.filter(({ at }) => at < distance).length;
  }
}
