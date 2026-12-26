import { STONES } from '../config/tuning';
import type { Planet, SingingStone } from '../data/types';
import type { Terrain } from './terrain';

/** A save remembers which stones are awake by these names. */
export const stoneId = (planet: Planet, index: number): string => `${planet.id}/stone-${index + 1}`;

export function countAwake(planet: Planet, awake: ReadonlySet<string>): number {
  return planet.layout.stones.filter((_, index) => awake.has(stoneId(planet, index))).length;
}

/** True once every stone of a planet sings. */
export function isChorus(planet: Planet, awake: ReadonlySet<string>): boolean {
  const { length } = planet.layout.stones;
  return length > 0 && countAwake(planet, awake) === length;
}

/** Notices the moment when the explorer walks into a stone's reach. */
export class StoneTouch {
  private touching: number | undefined;

  constructor(
    private readonly stones: readonly SingingStone[],
    private readonly terrain: Terrain,
  ) {}

  /** @returns the number of a stone that was touched just now, once per visit. */
  update(x: number, y: number): number | undefined {
    const found = this.stones.findIndex((stone) => {
      const foot = this.terrain.groundY(stone.x);
      const isBeside = Math.abs(stone.x - x) <= stone.width / 2 + STONES.reach;
      // Whoever flies past would easily miss it.
      const room = this.terrain.sky ? STONES.reachInSky : 0;
      return isBeside && y <= foot + STONES.reach + room && y >= foot - stone.height - room;
    });
    const before = this.touching;
    this.touching = found === -1 ? undefined : found;
    return this.touching === before ? undefined : this.touching;
  }
}
