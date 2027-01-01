import { adventureOf } from '../data/adventures';
import type { Planet } from '../data/types';
import { isMissionDone } from './adventure/saved';
import { countAllFound, countAllTargets, isEndingUnlocked, isPlanetComplete, recommendedPlanet, type Scans } from './progress';

/** The parts of a saved game that say how far the whole trip has come. */
export interface Travels {
  scans: Scans;
  steps: ReadonlySet<string>;
}

/** Is the main thing to do on this planet done? In calm mode, there are only discoveries. */
export function isStopDone(planet: Planet, { scans, steps }: Travels, isCalm: boolean): boolean {
  const adventure = isCalm ? undefined : adventureOf(planet.id);
  return adventure ? isMissionDone(planet, adventure, steps) : isPlanetComplete(planet, scans);
}

export function countStopsDone(planets: readonly Planet[], travels: Travels, isCalm: boolean): number {
  return planets.filter((planet) => isStopDone(planet, travels, isCalm)).length;
}

/** Where to go next: to the first stop that is not done. After that, to the first discovery that is left. */
export function nextStop(planets: readonly Planet[], travels: Travels, isCalm: boolean): Planet | undefined {
  const inOrder = [...planets].sort((a, b) => a.visitOrder - b.visitOrder);
  return inOrder.find((it) => !isStopDone(it, travels, isCalm)) ?? recommendedPlanet(planets, travels.scans);
}

/** Has somebody been there already? In an old saved game, that may have happened in another order. */
function hasBeenThere({ id, targets }: Planet, { scans, steps }: Travels): boolean {
  return targets.some((target) => scans.has(target.id)) || [...steps].some((step) => step.startsWith(`${id}/`));
}

/**
 * The story has an order: Lima says on every planet where she flew next, and nobody can follow her
 * before they have heard that. So a planet opens as soon as everything before it is done.
 */
export function isOpen(planets: readonly Planet[], planet: Planet, travels: Travels, isCalm: boolean): boolean {
  const before = planets.filter(({ visitOrder }) => visitOrder < planet.visitOrder);
  return before.every((it) => isStopDone(it, travels, isCalm)) || hasBeenThere(planet, travels);
}

/** The ending opens after every mission, or after every discovery. Both ways are fine. */
export function isTripOver(planets: readonly Planet[], travels: Travels): boolean {
  return isEndingUnlocked(planets, travels.scans) || countStopsDone(planets, travels, false) === planets.length;
}

/** How far everything is, in a few words. Calm mode has no missions, so it does not mention them. */
export function progressText(planets: readonly Planet[], travels: Travels, isCalm: boolean): string {
  const discoveries = `${countAllFound(planets, travels.scans)} of ${countAllTargets(planets)} discoveries`;
  if (isCalm) return discoveries;
  return `${countStopsDone(planets, travels, isCalm)} of ${planets.length} missions  ·  ${discoveries}`;
}
