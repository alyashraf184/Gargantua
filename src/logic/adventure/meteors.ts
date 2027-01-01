import { BODY, METEORS } from '../../config/adventureTuning';
import type { Layout } from '../../data/types';
import type { Terrain } from '../terrain';
import type { Part, Tick } from './events';
import { isInside } from './shadows';
import { topAt } from './skyfall';

/** A shard that falls out of the sky. It never hurts, and it wants to be caught. */
export interface Meteor {
  x: number;
  y: number;
  /** Where it will touch the ground. */
  readonly goal: { readonly x: number; readonly y: number };
  /** Seconds until it is down. Below zero, it lies there and glows. */
  left: number;
}

/** A few shards fall close to the explorer while it rains stars. */
export class Meteors implements Part {
  readonly flying: Meteor[] = [];
  /** The sky decides about this. */
  isRaining = false;
  /** Caught since the rain began. */
  caught = 0;
  private wait = 0;
  private side: -1 | 1 = 1;

  constructor(
    private readonly layout: Layout,
    private readonly random: () => number,
  ) {}

  /** It starts to rain. Everybody begins with an empty hand. */
  begin(): void {
    this.caught = 0;
    this.wait = 0;
  }

  step({ seconds, walker, terrain, tell }: Tick): void {
    if (this.isRaining) this.wait -= seconds;
    if (this.isRaining && this.wait <= 0) {
      this.wait = METEORS.every[0] + (METEORS.every[1] - METEORS.every[0]) * this.random();
      this.drop(walker.x + walker.vx * METEORS.looksAhead, terrain, tell);
    }
    for (const meteor of [...this.flying]) {
      const wasFlying = meteor.left > 0;
      meteor.left -= seconds;
      const away = Math.max(0, meteor.left);
      meteor.x = meteor.goal.x - METEORS.speedX * away;
      meteor.y = meteor.goal.y - METEORS.rests - METEORS.speedY * away;
      const spot = { x: meteor.x, y: meteor.y };
      if (isInReach(meteor, walker)) {
        this.remove(meteor);
        this.caught++;
        tell({ kind: 'meteor', what: 'caught', count: this.caught, ...spot });
      } else if (wasFlying && meteor.left <= 0) {
        tell({ kind: 'meteor', what: 'lands', count: this.caught, ...spot });
      } else if (meteor.left < -METEORS.glowSeconds) {
        this.remove(meteor);
      }
    }
  }

  reset(): void {
    this.flying.length = 0;
    this.isRaining = false;
  }

  private remove(meteor: Meteor): void {
    this.flying.splice(this.flying.indexOf(meteor), 1);
  }

  /** Left and right take turns, so there is always a reason to run. */
  private drop(around: number, terrain: Terrain, tell: Tick['tell']): void {
    const [near, far] = METEORS.away;
    const away = near + (far - near) * this.random();
    this.side = this.side === 1 ? -1 : 1;
    const x = [around + this.side * away, around - this.side * away].find((it) => this.isGoodPlace(it));
    if (x === undefined) return;
    const goal = { x, y: topAt(terrain, x) };
    const left = METEORS.fallSeconds;
    this.flying.push({ x: x - METEORS.speedX * left, y: goal.y - METEORS.speedY * left, goal, left });
    tell({ kind: 'meteor', what: 'falls', count: this.caught, ...goal });
  }

  /** Nobody should be led into the heat, the cold, or off the edge of the world. */
  private isGoodPlace(x: number): boolean {
    const { width, harsh, pools } = this.layout;
    return x > METEORS.edge && x < width - METEORS.edge && !isInside(harsh, x) && !isInside(pools, x);
  }
}

function isInReach({ x, y }: Meteor, walker: { x: number; y: number }): boolean {
  return Math.hypot(x - walker.x, y - (walker.y - BODY.height / 2)) <= METEORS.reach;
}
