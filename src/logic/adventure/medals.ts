import type { Adventure } from '../../data/adventure';
import type { Planet } from '../../data/types';
import { flightMedalId, flightShardsFound, SHARDS_PER_FLIGHT } from '../flight/saved';
import { shardsFound } from './saved';

/** What somebody can be proud of on every planet, apart from finishing the mission. */
export type Medal =
  /** The way there without a single hit, and with every shard. */
  | 'flight'
  /** The whole mission without a single hit. */
  | 'unhurt'
  /** The whole mission faster than its `swift` time. */
  | 'swift'
  /** Every shard, on the way and on the planet. */
  | 'crystals';

export const MEDALS: readonly Medal[] = ['flight', 'unhurt', 'swift', 'crystals'];

type PlanetId = Pick<Planet, 'id'>;

/** Medals are saved as names in the same list as the steps of the missions. */
const medalId = ({ id }: PlanetId, medal: 'unhurt' | 'swift'): string => `${id}/medal-${medal}`;
const TIME = '/time-';

/** How a mission went that was played from its first step to its last in one go. */
export interface Performance {
  hits: number;
  seconds: number;
}

/**
 * The names to save after a mission. Times are saved in whole seconds, and only if
 * they are better than before. Otherwise the list would grow with every game.
 */
export function namesFor(
  planet: PlanetId,
  { mission }: Adventure,
  { hits, seconds }: Performance,
  steps: ReadonlySet<string> = new Set(),
): string[] {
  const time = Math.ceil(seconds);
  return [
    ...(time < (bestTime(planet, steps) ?? Infinity) ? [`${planet.id}${TIME}${time}`] : []),
    ...(hits === 0 ? [medalId(planet, 'unhurt')] : []),
    ...(seconds <= mission.swift ? [medalId(planet, 'swift')] : []),
  ];
}

/** Everything about a saved game that medals are made of. */
export interface Achievements {
  steps: ReadonlySet<string>;
  shards: ReadonlySet<string>;
}

export function medalsOf(planet: Planet, adventure: Adventure, { steps, shards }: Achievements): Set<Medal> {
  const earned = new Set<Medal>();
  if (steps.has(flightMedalId(planet.id))) earned.add('flight');
  for (const medal of ['unhurt', 'swift'] as const) if (steps.has(medalId(planet, medal))) earned.add(medal);
  const found = shardsFound(planet, adventure, shards).length + flightShardsFound(planet, shards).length;
  if (found === adventure.shards.length + SHARDS_PER_FLIGHT) earned.add('crystals');
  return earned;
}

/** The best time for the whole mission in seconds, if it was ever played in one go. */
export function bestTime({ id }: PlanetId, steps: ReadonlySet<string>): number | undefined {
  const start = `${id}${TIME}`;
  const times = [...steps].filter((name) => name.startsWith(start)).map((name) => Number(name.slice(start.length)));
  const valid = times.filter((it) => Number.isFinite(it) && it > 0);
  return valid.length > 0 ? Math.min(...valid) : undefined;
}
