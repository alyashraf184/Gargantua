import { HULL, NEAR_MISS, ROCKS } from '../../config/flightTuning';
import type { Point } from '../lens';
import { rockAt, type RockPlan } from './course';
import { gapTo } from './shipShape';

/** One rock while the flight is running. */
export interface Rock extends Point {
  readonly plan: RockPlan;
  /** A pulse has turned it into dust. */
  isBroken: boolean;
  /** How far a pulse has pushed it away, and how fast it still moves. */
  readonly push: { x: number; y: number; vx: number; vy: number };
  /** The smallest gap between it and the ship so far. */
  closest: number;
}

/** Rocks farther away than this from the picture do not matter yet. */
const NEARBY = { behind: 260, ahead: 1650 } as const;

/** All rocks of a flight. */
export class RockField {
  readonly all: readonly Rock[];
  /** The ones in the picture, or almost. Some of them may be broken. */
  near: readonly Rock[] = [];

  constructor(plans: readonly RockPlan[]) {
    this.all = plans.map((plan) => ({ plan, ...rockAt(plan, 0), isBroken: false, push: { x: 0, y: 0, vx: 0, vy: 0 }, closest: Infinity }));
  }

  /** Every rock is whole again, and back in its place. */
  reset(distance: number): void {
    for (const rock of this.all) {
      rock.isBroken = false;
      rock.closest = Infinity;
      Object.assign(rock.push, { x: 0, y: 0, vx: 0, vy: 0 });
    }
    this.step(0, distance);
  }

  /** @param distance how far the ship has come */
  step(seconds: number, distance: number): void {
    this.near = this.all.filter(({ plan: { x } }) => x > distance - NEARBY.behind && x < distance + NEARBY.ahead);
    for (const rock of this.near) {
      const { push, plan } = rock;
      const slower = Math.exp(-ROCKS.pushFriction * seconds);
      push.vx *= slower;
      push.vy *= slower;
      push.x += push.vx * seconds;
      push.y += push.vy * seconds;
      const { x, y } = rockAt(plan, distance);
      rock.x = x + push.x;
      rock.y = y + push.y;
    }
  }

  /** The rock that touches the ship, if there is one. */
  touching(ship: Point): Rock | undefined {
    return this.near.find(
      ({ x, y, plan, isBroken }) => !isBroken && gapTo(ship, x, y, plan.radius * ROCKS.hitShare) < 0,
    );
  }

  /**
   * Call it once per tick. The rock that has just gone by without touching the
   * ship, but only by a hair. Every rock counts once. Curtains and walls do not.
   */
  grazing(ship: Point): Rock | undefined {
    let grazed: Rock | undefined;
    for (const rock of this.near) {
      const { x, y, plan, isBroken, closest } = rock;
      const isFar = Math.abs(x - ship.x) > plan.radius + HULL.halfLength + HULL.radius + NEAR_MISS.gap;
      if (isBroken || plan.opensWith || isFar) continue;
      const gap = gapTo(ship, x, y, plan.radius * ROCKS.hitShare);
      rock.closest = Math.min(closest, gap);
      const isGoingAway = gap > closest;
      if (!isGoingAway || closest <= 0 || closest >= NEAR_MISS.gap) continue;
      // Zero means that it does not count a second time.
      rock.closest = 0;
      grazed ??= rock;
    }
    return grazed;
  }

  /** Small rocks turn to dust, and medium ones fly away. @returns the broken ones */
  pulse(from: Point, reach: number): Rock[] {
    const broken: Rock[] = [];
    for (const rock of this.near) {
      const { size, radius } = rock.plan;
      const [dx, dy] = [rock.x - from.x, rock.y - from.y];
      const distance = Math.hypot(dx, dy) || 1;
      if (rock.isBroken || distance > reach + radius) continue;
      if (size === 'small') {
        rock.isBroken = true;
        broken.push(rock);
      } else if (size === 'medium') {
        rock.push.vx = (dx / distance) * ROCKS.pushSpeed;
        rock.push.vy = (dy / distance) * ROCKS.pushSpeed;
      }
    }
    return broken;
  }
}
