import { planetById, PLANETS, systemOf } from '../src/data/planets';
import type { Planet } from '../src/data/types';

/**
 * Tools to work out the numbers in the texts again, such as "82%". If someone
 * updates a measurement, the test for the text that mentions it fails, so the
 * two can never drift apart.
 */

// Our own neighborhood, from the NASA fact sheets listed in SOURCES.
export const SUN = { temperatureK: 5772, radiusKm: 695_700 };
export const JUPITER_RADIUS_KM = 71_492;
export const EARTH_RADIUS_KM = 6_371;
/** All of Earth, and all the water in its oceans. */
export const EARTH_MASS_KG = 5.972e24;
export const EARTH_OCEANS_KG = 1.4e21;
export const MOON = { radiusKm: 1_737.4, distanceKm: 384_400 };
export const MERCURY_ORBIT_AU = 0.387;
export const AU_KM = 149_597_870.7;

/** Everything that the card of a scan target says. */
export function textOf(targetId: string): string {
  const target = PLANETS.flatMap((planet) => planet.targets).find(({ id }) => id === targetId);
  if (!target) throw new Error(`No target called ${targetId}.`);
  return [...target.story, target.compare].join(' ');
}

export const artNotesOf = (planet: Planet): string => planet.artNotes.join(' ');

export const celsius = (kelvin: number): number => kelvin - 273.15;
export const near = (value: number, step: number): number => Math.round(value / step) * step;

/** How wide something looks in the sky, in degrees. */
export const width = (radiusKm: number, distanceKm: number): number =>
  (2 * Math.asin(radiusKm / distanceKm) * 180) / Math.PI;

/** How wide the star of a planet looks, compared with our Sun from Earth. */
export function starWidth(planet: Planet): number {
  const radiusKm = systemOf(planet).starRadiusSuns.value * SUN.radiusKm;
  return width(radiusKm, planet.orbitAu.value * AU_KM) / width(SUN.radiusKm, AU_KM);
}

/** How strong the starlight is, compared with sunlight on Earth. */
export function starlight(planet: Planet): number {
  const { starRadiusSuns, starTemperatureK } = systemOf(planet);
  const power = starRadiusSuns.value ** 2 * (starTemperatureK.value / SUN.temperatureK) ** 4;
  return power / planet.orbitAu.value ** 2;
}

/** Another planet of the same star. */
export function siblingOf(planet: Planet, name: string) {
  const found = systemOf(planet).planets.find((it) => it.name === name);
  if (!found) throw new Error(`No planet ${name}.`);
  return found;
}

/** How wide a neighbor looks at its closest, compared with our Moon from Earth. */
export function widthInMoons(planet: Planet, name: string): number {
  const { orbitAu, radiusEarths } = siblingOf(planet, name);
  const distanceKm = Math.abs(planet.orbitAu.value - orbitAu) * AU_KM;
  return width(radiusEarths * EARTH_RADIUS_KM, distanceKm) / width(MOON.radiusKm, MOON.distanceKm);
}

export const e = planetById('trappist-1e');
export const h = planetById('trappist-1h');
export const g = planetById('trappist-1g');
export const f = planetById('trappist-1f');
export const b = planetById('trappist-1b');
export const cancri = planetById('55-cancri-e');
export const lhs = planetById('lhs-1140-b');
export const lp = planetById('lp-791-18-d');
export const hd = planetById('hd-189733-b');
export const trappist = systemOf(e);
