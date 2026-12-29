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
