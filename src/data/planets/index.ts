import { SYSTEMS } from '../systems';
import type { Planet, StarSystem } from '../types';
import { cancri55e } from './cancri55e';
import { hd189733b } from './hd189733b';
import { lhs1140b } from './lhs1140b';
import { lp79118d } from './lp79118d';
import { trappist1b } from './trappist1b';
import { trappist1e } from './trappist1e';
import { trappist1f } from './trappist1f';
import { trappist1g } from './trappist1g';
import { trappist1h } from './trappist1h';

export { SOURCES } from '../sources';
export { SYSTEMS };

/**
 * Every planet has its own file in this folder. To add one: copy a file, change
 * it, and put it into this list. If it has a new star, add that to systems.ts,
 * and its sources to sources.ts. As long as you reuse an existing `terrain` and
 * hazard `kind`, no other file has to change. Run `npm test` afterwards. It
 * checks the new entry and tells you in plain words if something is off.
 *
 * They are shown in this order.
 */
export const PLANETS: readonly Planet[] = [
  trappist1e, trappist1h, trappist1g, trappist1f, trappist1b, cancri55e, lhs1140b, lp79118d,
  hd189733b,
];

export function planetById(id: string): Planet {
  const planet = PLANETS.find((candidate) => candidate.id === id);
  if (!planet) throw new Error(`There is no planet called "${id}".`);
  return planet;
}

export function systemOf(planet: Planet): StarSystem {
  const system = SYSTEMS.find((candidate) => candidate.id === planet.system);
  if (!system) throw new Error(`There is no star system called "${planet.system}".`);
  return system;
}
