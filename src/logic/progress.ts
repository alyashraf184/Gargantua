import type { Planet } from '../data/types';

/** The ids of everything the player has scanned so far. */
export type Scans = ReadonlySet<string>;

export function countFound(planet: Planet, scans: Scans): number {
  return planet.targets.filter((target) => scans.has(target.id)).length;
}

export function countAllFound(planets: readonly Planet[], scans: Scans): number {
  return planets.reduce((sum, planet) => sum + countFound(planet, scans), 0);
}

export function countAllTargets(planets: readonly Planet[]): number {
  return planets.reduce((sum, planet) => sum + planet.targets.length, 0);
}

export function isPlanetComplete(planet: Planet, scans: Scans): boolean {
  return countFound(planet, scans) === planet.targets.length;
}

/** The ending opens once everything on every planet has been scanned. */
export function isEndingUnlocked(planets: readonly Planet[], scans: Scans): boolean {
  const total = countAllTargets(planets);
  return total > 0 && countAllFound(planets, scans) === total;
}

/** The planet we suggest next: the first one, in visiting order, with scans left. */
export function recommendedPlanet(
  planets: readonly Planet[],
  scans: Scans,
): Planet | undefined {
  return [...planets]
    .sort((a, b) => a.visitOrder - b.visitOrder)
    .find((planet) => !isPlanetComplete(planet, scans));
}
