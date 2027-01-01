import { adventureOf } from '../../data/adventures';
import type { Planet } from '../../data/types';
import { SCARVES } from '../../data/scarves';
import { UPGRADES, type Upgrade } from '../../data/upgrades';
import { flightShardsFound } from '../flight/saved';
import { chainShardId, isMissionDone, meteorShardsFound, shardsFound } from './saved';

/**
 * The purse is never saved. It is always counted again from what was found and
 * what was built, so it cannot get out of step.
 */

/** The parts of a saved game that matter here. */
export interface Belongings {
  shards: ReadonlySet<string>;
  /** Mission steps that are done. */
  steps: ReadonlySet<string>;
  upgrades: ReadonlySet<string>;
}

/** All shards that were ever picked up, on a planet or on the way to it, or earned with a mission. */
export function shardsEarned(planets: readonly Planet[], { shards, steps }: Belongings): number {
  return planets.reduce((sum, planet) => {
    const onTheWay = sum + flightShardsFound(planet, shards).length;
    const adventure = adventureOf(planet.id);
    if (!adventure) return onTheWay;
    const reward = isMissionDone(planet, adventure, steps) ? adventure.mission.reward : 0;
    const surprises = (shards.has(chainShardId(planet.id)) ? 1 : 0) + meteorShardsFound(planet.id, shards);
    return onTheWay + shardsFound(planet, adventure, shards).length + surprises + reward;
  }, 0);
}

export function shardsLeft(planets: readonly Planet[], belongings: Belongings): number {
  const spent = [...UPGRADES, ...SCARVES].filter(({ id }) => belongings.upgrades.has(id)).reduce((sum, { cost }) => sum + cost, 0);
  return Math.max(0, shardsEarned(planets, belongings) - spent);
}

export type UpgradeState =
  | 'built'
  | 'ready'
  /** Something else has to be built before. */
  | 'waiting'
  | 'too-expensive';

/** @param left shards in the purse */
export function stateOf({ id, cost, after }: Upgrade, built: ReadonlySet<string>, left: number): UpgradeState {
  if (built.has(id)) return 'built';
  if (after && !built.has(after)) return 'waiting';
  return cost <= left ? 'ready' : 'too-expensive';
}
