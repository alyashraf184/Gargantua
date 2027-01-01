import { METEORS } from '../../config/adventureTuning';
import type { Adventure, MissionStep } from '../../data/adventure';
import type { Planet } from '../../data/types';

/** How the save file names everything that belongs to an adventure. */

export const shardId = (planetId: string, index: number): string => `${planetId}/shard-${index + 1}`;
/** The one shard that somebody wins with a long chain of bounces. It is a surprise, so no counter shows it. */
export const chainShardId = (planetId: string): string => `${planetId}/shard-chain`;
/** Shards that were caught while it rained stars. They are a surprise, too. */
export const meteorShardId = (planetId: string, index: number): string => `${planetId}/shard-meteor-${index + 1}`;
export const stepId = (planetId: string, index: number): string => `${planetId}/step-${index + 1}`;
export const itemId = (planetId: string, step: number, index: number): string =>
  `${stepId(planetId, step)}/item-${index + 1}`;

/** Where a mission goes on after a break. */
export interface MissionProgress {
  stepsDone: number;
  /** Numbers of the things that were already picked up for the current step. */
  items: number[];
}

/** Numbers of the shards that were already found. */
export function shardsFound({ id }: Pick<Planet, 'id'>, { shards }: Adventure, saved: ReadonlySet<string>): number[] {
  return shards.map((_, index) => index).filter((index) => saved.has(shardId(id, index)));
}

/** How many shards somebody has caught out of the sky of this planet. */
export function meteorShardsFound(planetId: string, saved: ReadonlySet<string>): number {
  return Array.from({ length: METEORS.prizes }, (_, index) => meteorShardId(planetId, index)).filter((id) => saved.has(id)).length;
}

/** Two tabs can each find a part of the things. Together, that is a finished step. */
function isStepDone(planetId: string, step: MissionStep, index: number, saved: ReadonlySet<string>): boolean {
  if (saved.has(stepId(planetId, index))) return true;
  return step.do === 'collect' && step.spots.every((_, item) => saved.has(itemId(planetId, index, item)));
}

export function missionProgress(
  { id }: Pick<Planet, 'id'>,
  { mission: { steps } }: Adventure,
  saved: ReadonlySet<string>,
): MissionProgress {
  const firstOpen = steps.findIndex((step, index) => !isStepDone(id, step, index, saved));
  let stepsDone = firstOpen === -1 ? steps.length : firstOpen;
  // An escape cannot be continued later. It starts again at the machine before it.
  if (steps[stepsDone]?.do === 'reach') stepsDone--;
  const step = steps[stepsDone];
  const spots = step?.do === 'collect' ? step.spots : [];
  const items = spots.map((_, index) => index).filter((index) => saved.has(itemId(id, stepsDone, index)));
  return { stepsDone, items };
}

export const isMissionDone = (
  { id }: Pick<Planet, 'id'>,
  { mission }: Adventure,
  saved: ReadonlySet<string>,
): boolean => mission.steps.every((step, index) => isStepDone(id, step, index, saved));
