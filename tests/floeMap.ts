import { FLOES } from '../src/config/adventureTuning';
import type { FloePlan } from '../src/data/adventure';
import { floeOf, restingLedge, type Tide } from '../src/logic/adventure/floes';
import type { Terrain } from '../src/logic/terrain';
import type { Walker } from '../src/logic/walker';

/** From this far away, a jump may end on a floe. */
const NEAR = 150;
/** One trip, and the rest before it. */
export const RIDE_SECONDS = FLOES.driftSeconds + FLOES.restSeconds;

/**
 * What the robot knows about ice floes that drift. It only ever thinks about the
 * two moments in which they rest, because then nothing moves.
 */
export class FloeMap {
  constructor(
    private readonly floes: readonly FloePlan[],
    private readonly terrain: Terrain,
    /** Number of their first ledge. */
    private readonly first: number,
  ) {
    this.show(undefined);
  }

  /** Puts all floes where they are at this moment. Undefined: nobody knows, so none of them counts. */
  show(tide: Tide | undefined): void {
    const { goneLedges } = this.terrain;
    this.floes.forEach((_, index) => {
      for (const part of [0, 1, 2]) goneLedges.add(this.first + index * 3 + part);
      if (tide !== undefined) goneLedges.delete(this.first + restingLedge(index, tide));
    });
  }

  /** When does the floe rest that somebody stands on? Undefined for all other places. */
  tideOf({ standingOn }: Pick<Walker, 'standingOn'>): Tide | undefined {
    return typeof standingOn === 'number' ? floeOf(standingOn - this.first, this.floes.length)?.tide : undefined;
  }

  isNear(x: number): boolean {
    return this.floes.some(({ stops, width }) => stops.some((stop) => x > stop - NEAR && x < stop + width + NEAR));
  }

  /** Stays on the floe until it rests at its other place. */
  ride(walker: Walker): void {
    const floe =
      typeof walker.standingOn === 'number' ? floeOf(walker.standingOn - this.first, this.floes.length) : undefined;
    if (floe?.tide === undefined) throw new Error('Nobody can ride without a floe.');
    const { stops } = this.floes[floe.index]!;
    const other = floe.tide === 0 ? 1 : 0;
    walker.x += stops[other] - stops[floe.tide];
    walker.standingOn = this.first + restingLedge(floe.index, other);
  }
}
