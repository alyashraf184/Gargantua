import { FLOES } from '../../config/adventureTuning';
import type { FloePlan } from '../../data/adventure';
import type { Ledge } from '../../data/types';
import type { Terrain } from '../terrain';
import type { Walker } from '../walker';
import type { Part, Tick } from './events';

/** The two times at which the floes rest: at their first places, or at their second ones. */
export type Tide = 0 | 1;

/** Every floe is three ledges in the terrain, and only one of them is there at the same time. */
const LEDGES_PER_FLOE = 3;

/**
 * One ledge drifts, and the other two wait at the places where the floe rests.
 * So the robot players can make a map of everything that you can stand on.
 */
export function ledgesOf({ y, width, stops }: FloePlan): Ledge[] {
  return [stops[0], ...stops].map((x) => ({ x, y, width }));
}

/** Which floe is this ledge, and is it at rest? The number counts from the first ledge of all floes. */
export function floeOf(number: number, count: number): { index: number; tide: Tide | undefined } | undefined {
  if (number < 0 || number >= count * LEDGES_PER_FLOE) return undefined;
  const part = number % LEDGES_PER_FLOE;
  return { index: Math.floor(number / LEDGES_PER_FLOE), tide: part === 0 ? undefined : part === 1 ? 0 : 1 };
}

/** Number of the ledge at the place where a floe rests. */
export const restingLedge = (index: number, tide: Tide): number => index * LEDGES_PER_FLOE + 1 + tide;

/** One piece of ice on its way. */
export interface Floe {
  readonly plan: FloePlan;
  /** Its left side. */
  x: number;
  /** In pixels per second. Below zero is to the left. */
  speed: number;
}

/**
 * Ice floes that drift back and forth. All of them move at the same time and rest
 * at the same time. While they rest, every floe is close to one of its neighbors,
 * and after the next trip it is close to the other one.
 */
export class Floes implements Part {
  readonly floes: readonly Floe[];
  isResting = true;
  /** Where they rest, or where the trip has begun. */
  tide: Tide = 0;
  /** Seconds until the trip begins or ends. */
  left: number = FLOES.restSeconds;
  /** The floe that carried somebody a moment ago. */
  private carried: number | undefined;

  /** @param first the number of their first ledge in the terrain */
  constructor(
    plans: readonly FloePlan[],
    private readonly terrain: Terrain,
    private readonly first: number,
  ) {
    this.floes = plans.map((plan) => ({ plan, x: plan.stops[0], speed: 0 }));
    this.show();
  }

  step({ seconds, walker }: Tick): void {
    if (this.floes.length === 0) return;
    this.left -= seconds;
    if (this.left <= 0) {
      if (!this.isResting) this.tide = this.tide === 0 ? 1 : 0;
      this.isResting = !this.isResting;
      this.left = this.isResting ? FLOES.restSeconds : FLOES.driftSeconds;
    }
    const rider = this.riderOf(walker);
    this.floes.forEach((floe, index) => {
      const before = floe.x;
      floe.x = this.placeOf(floe.plan);
      floe.speed = (floe.x - before) / seconds;
      if (index === rider) walker.x += floe.x - before;
    });
    this.show();
    this.carry(walker, rider);
  }

  reset(): void {
    this.isResting = true;
    this.tide = 0;
    this.left = FLOES.restSeconds;
    this.carried = undefined;
    for (const floe of this.floes) {
      [floe.x] = floe.plan.stops;
      floe.speed = 0;
    }
    this.show();
  }

  /** True while somebody stands on a floe that is on its way. */
  isDriftingWith(walker: Walker): boolean {
    return !this.isResting && this.riderOf(walker) !== undefined;
  }

  private riderOf({ standingOn }: Walker): number | undefined {
    if (typeof standingOn !== 'number') return undefined;
    return floeOf(standingOn - this.first, this.floes.length)?.index;
  }

  private carry(walker: Walker, rider: number | undefined): void {
    if (rider !== undefined) {
      // On the ice, only the speed compared with the ice counts.
      if (this.carried === undefined) walker.vx -= this.floes[rider].speed;
      walker.standingOn = this.first + this.numberNow(rider);
    } else if (this.carried !== undefined && walker.standingOn === null) {
      // Whoever jumps off keeps the speed of the floe.
      walker.vx += this.floes[this.carried].speed;
    }
    this.carried = rider;
  }

  /** They start slowly and stop slowly. */
  private placeOf({ stops }: FloePlan): number {
    const from = stops[this.tide];
    if (this.isResting) return from;
    const t = 1 - this.left / FLOES.driftSeconds;
    return from + (stops[this.tide === 0 ? 1 : 0] - from) * t * t * (3 - 2 * t);
  }

  /** The ledge of a floe that is there right now. */
  private numberNow(index: number): number {
    return this.isResting ? restingLedge(index, this.tide) : index * LEDGES_PER_FLOE;
  }

  private show(): void {
    const { goneLedges, ledges } = this.terrain;
    this.floes.forEach(({ x }, index) => {
      const drifting = index * LEDGES_PER_FLOE;
      ledges[this.first + drifting].x = x;
      for (let number = drifting; number < drifting + LEDGES_PER_FLOE; number++) {
        if (number === this.numberNow(index)) goneLedges.delete(this.first + number);
        else goneLedges.add(this.first + number);
      }
    });
  }
}
