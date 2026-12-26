import type { Planet, StarSystem } from '../data/types';

const EARTH_RADII_PER_SUN = 109.2;
/** How many Earth radii fit into one AU, the distance from Earth to the Sun. */
const EARTH_RADII_PER_AU = 23_481;

/**
 * We draw them this many times wider than they would look next to the star. The
 * logbook says so, in the planet's `artNotes`.
 */
export const ENLARGED = 2.2;

/** Another planet of the same star, as seen in the sky. */
export interface Neighbor {
  name: string;
  /** Its width compared with the star's width in the same sky, at its closest. */
  widthInStars: number;
  /** The farthest it ever gets from the star in the sky, in degrees. */
  farthestDegrees: number;
}

/**
 * Works out how the other planets look from this one, from measured sizes and
 * orbits. Only planets closer to the star are included: those stay near the star
 * in the sky, just like Venus does for us.
 */
export function innerNeighbors(planet: Planet, system: StarSystem): Neighbor[] {
  const orbit = planet.orbitAu.value;
  const starWidth = (system.starRadiusSuns.value * EARTH_RADII_PER_SUN) / (orbit * EARTH_RADII_PER_AU);
  return system.planets
    .filter((other) => other.orbitAu < orbit)
    .map((other) => {
      const distance = (orbit - other.orbitAu) * EARTH_RADII_PER_AU;
      return {
        name: other.name,
        widthInStars: other.radiusEarths / distance / starWidth,
        farthestDegrees: (Math.asin(other.orbitAu / orbit) * 180) / Math.PI,
      };
    });
}

/**
 * How much of the star another planet hides while it passes in front of it, from
 * 0 to 1. Both are nearly round discs, so only their widths in the sky matter.
 */
export function shareCovered(planet: Planet, system: StarSystem, name: string): number {
  const neighbor = innerNeighbors(planet, system).find((it) => it.name === name);
  if (!neighbor) throw new Error(`No planet called "${name}" ever passes in front of the star here.`);
  return neighbor.widthInStars ** 2;
}
