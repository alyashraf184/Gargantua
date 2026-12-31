import { BODY, SKYFALL } from '../../config/adventureTuning';
import type { Stretch } from '../../data/types';
import { isOverLedge, ledgeY, type Terrain } from '../terrain';
import { isInside } from './shadows';

/** A rock on its way down. A mark on the ground shows where it will hit. */
export interface FallingRock {
  x: number;
  /** Height of the ground there, or of the ledge that is in its way. */
  y: number;
  /** Seconds until it hits. */
  left: number;
  /** True if there could really be rocks like this one. Then it also hurts in Reality View. */
  isReal: boolean;
}

/** Which rocks fall right now. */
export interface Shower {
  /** They only fall here. Undefined means: no new ones. */
  where: readonly Stretch[] | undefined;
  /** How many times as often as usual. */
  pace?: number;
  isReal?: boolean;
}

/** Somebody can stand this much lower than the place where a rock lands, because the ground may be steep. */
const ON_A_SLOPE = 30;

/** Rocks that fall from the sky while something big is going on. */
export class Skyfall {
  readonly rocks: FallingRock[] = [];
  private untilNext: number = SKYFALL.every[0];

  constructor(
    private readonly terrain: Terrain,
    /** Nothing falls here. */
    private readonly roofs: readonly Stretch[],
    private readonly random: () => number,
  ) {}

  /** @returns all rocks that hit the ground on this tick */
  step(
    seconds: number,
    { where, pace = 1, isReal = false }: Shower,
    { x, vx }: { x: number; vx: number },
  ): FallingRock[] {
    for (const rock of this.rocks) rock.left -= seconds;
    const landed = this.rocks.filter(({ left }) => left <= 0);
    if (landed.length > 0) {
      this.rocks.splice(0, this.rocks.length, ...this.rocks.filter(({ left }) => left > 0));
    }

    this.untilNext -= seconds * pace;
    if (where && this.untilNext <= 0) {
      const [shortest, longest] = SKYFALL.every;
      this.untilNext = shortest + (longest - shortest) * this.random();
      this.drop(where, x + vx * SKYFALL.warningSeconds, isReal);
    }
    return landed;
  }

  /** Did a rock that just landed hit somebody standing here? */
  hits(rock: FallingRock, x: number, y: number): boolean {
    const isBeside = Math.abs(rock.x - x) < SKYFALL.reach + BODY.halfWidth;
    // Whoever is below a ledge is safe from everything that lands on it.
    return isBeside && y > rock.y - SKYFALL.reach * 2 && y < rock.y + ON_A_SLOPE;
  }

  clear(): void {
    this.rocks.length = 0;
    this.untilNext = SKYFALL.every[1];
  }

  private drop(where: readonly Stretch[], around: number, isReal: boolean): void {
    const x = around + (this.random() * 2 - 1) * SKYFALL.spread;
    if (!isInside(where, x) || isInside(this.roofs, x)) return;
    this.rocks.push({ x, y: topAt(this.terrain, x), left: SKYFALL.warningSeconds, isReal });
  }

}

/** The first thing on the way down from the sky. */
export function topAt(terrain: Terrain, x: number): number {
  const { ledges, goneLedges } = terrain;
  const inTheWay = ledges.filter((ledge, index) => !goneLedges.has(index) && isOverLedge(ledge, x));
  return Math.min(terrain.groundY(x), ...inTheWay.map((ledge) => ledgeY(ledge, x)));
}
