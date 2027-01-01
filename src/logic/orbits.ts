/** Small calculations about planets on their way around a star. */

/** One day out there takes this many seconds on the star map. */
export const MAP_DAY_SECONDS = 1.6;

/** A planet whose year somebody has measured. */
export interface KnownOrbit {
  orbitAu: number;
  yearDays: number;
}

/**
 * How long a year is at another distance from the same star. Johannes Kepler found this
 * rule in 1618: four times as far away means a year that is eight times as long.
 */
export function yearAt(orbitAu: number, known: KnownOrbit): number {
  return known.yearDays * (orbitAu / known.orbitAu) ** 1.5;
}

/** How far a planet has turned around its star after some time on the map, in radians. */
export function turnedAfter(seconds: number, yearDays: number): number {
  return ((seconds / (yearDays * MAP_DAY_SECONDS)) % 1) * Math.PI * 2;
}
