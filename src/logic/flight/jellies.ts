import { FLIGHT, JELLY } from '../../config/flightTuning';
import type { Point } from '../lens';
import { gapTo } from './shipShape';

/** One space jelly. Its place is on the screen. */
export interface Jelly extends Point {
  /** After a pulse it only wants to float away. */
  isHappy: boolean;
  /** Seconds since it showed up, for its slow swimming. */
  age: number;
}

/** It shows up at the right edge of the picture. */
const START_X = 1330;
const END_X = -90;

/**
 * Space jellies swim along with the ship and slowly come closer to its warm
 * engine. They do not mean any harm.
 */
export class Jellies {
  swimming: Jelly[] = [];
  private next = 0;
  private readonly plans: readonly { at: number; y: number }[];

  /** @param places where they meet the ship */
  constructor(places: readonly Point[]) {
    const way = (START_X - FLIGHT.startX) / (1 - JELLY.swimsAlong);
    this.plans = places.map(({ x, y }) => ({ at: x - FLIGHT.startX - way, y }));
  }

  /** @param lead how far the view is ahead of the ship. They always begin outside of the picture */
  step(seconds: number, distance: number, speed: number, ship: Point, lead = 0): void {
    while (this.next < this.plans.length && this.plans[this.next].at <= distance) {
      this.swimming.push({ x: START_X + lead, y: this.plans[this.next].y, isHappy: false, age: 0 });
      this.next++;
    }
    for (const jelly of this.swimming) {
      jelly.age += seconds;
      jelly.x -= speed * (1 - JELLY.swimsAlong) * seconds;
      if (jelly.isHappy) {
        const away = jelly.y < ship.y ? -1 : 1;
        jelly.y += away * JELLY.leaveSpeed * seconds;
      } else if (jelly.x > ship.x - 40) {
        const way = ship.y - jelly.y;
        jelly.y += Math.sign(way) * Math.min(Math.abs(way), JELLY.followSpeed * seconds);
      }
    }
    this.swimming = this.swimming.filter(({ x, y }) => x > END_X && y > -90 && y < 810);
  }

  isTouching(ship: Point): boolean {
    return this.swimming.some(({ x, y, isHappy }) => !isHappy && gapTo(ship, x, y, JELLY.radius) < 0);
  }

  /** @returns how many of them are happy now */
  pulse(from: Point, reach: number): number {
    const reached = this.swimming.filter(
      ({ x, y, isHappy }) => !isHappy && Math.hypot(x - from.x, y - from.y) < reach + JELLY.radius,
    );
    for (const jelly of reached) jelly.isHappy = true;
    return reached.length;
  }

  reset(distance: number): void {
    this.swimming = [];
    this.next = this.plans.filter(({ at }) => at < distance).length;
  }
}
