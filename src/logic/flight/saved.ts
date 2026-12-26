import type { Planet } from '../../data/types';
import { countFound } from '../progress';
import type { SaveStore } from '../save';

/** How the save file names everything that belongs to a flight. */

export const flightId = (planetId: string): string => `${planetId}/flight`;
export const flightShardId = (planetId: string, index: number): string => `${flightId(planetId)}-shard-${index + 1}`;

/** Every flight has this many shards. */
export const SHARDS_PER_FLIGHT = 6;

/** Numbers of the shards that were found on the way to a planet. */
export function flightShardsFound({ id }: Pick<Planet, 'id'>, saved: ReadonlySet<string>): number[] {
  return Array.from({ length: SHARDS_PER_FLIGHT }, (_, index) => index).filter((index) =>
    saved.has(flightShardId(id, index)),
  );
}

/** For a flight without a single hit that found every shard. */
export const flightMedalId = (planetId: string): string => `${planetId}/medal-flight`;

/** @param hits how often something hit the ship on the whole way */
export const earnsFlightMedal = (hits: number, shardsFound: number): boolean =>
  hits === 0 && shardsFound === SHARDS_PER_FLIGHT;

/** Somebody has been on this planet, after a safe landing. */
export const landingId = (planetId: string): string => `${planetId}/landed`;

type Progress = Pick<SaveStore, 'scans' | 'stones' | 'shards' | 'steps'>;

/**
 * After the first safe landing, nobody has to land here again. Older saves do not
 * know about landings. But whoever has found something on the ground was there.
 */
export function wasLandedOn(planet: Planet, { scans, stones, shards, steps }: Progress): boolean {
  const { id } = planet;
  if (steps.has(landingId(id)) || countFound(planet, scans) > 0) return true;
  // Things from the flight have other names, such as "somewhere/flight-shard-1".
  const onTheGround = [`${id}/stone-`, `${id}/shard-`, `${id}/step-`];
  return [...stones, ...shards, ...steps].some((name) => onTheGround.some((start) => name.startsWith(start)));
}

/** After the first flight, a tired pilot may skip it. */
export const wasFlown = ({ id }: Pick<Planet, 'id'>, steps: ReadonlySet<string>): boolean => steps.has(flightId(id));
