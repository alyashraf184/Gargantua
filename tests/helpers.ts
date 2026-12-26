import { GRIP, MOVE } from '../src/config/tuning';
import type { Adventure } from '../src/data/adventure';
import type { Planet } from '../src/data/types';
import { buildTerrain } from '../src/logic/adventure/adventureRun';
import { relativeGravity } from '../src/logic/gravity';
import type { Terrain } from '../src/logic/terrain';
import { createBody, type WalkerBody } from '../src/logic/walker';

export const TICK = 1 / MOVE.ticksPerSecond;

export function gravityOf(planet: Planet): number {
  return relativeGravity(planet.massEarths.value, planet.radiusEarths.value);
}

export function bodyFor(planet: Planet): WalkerBody {
  return createBody(gravityOf(planet), GRIP[planet.terrain]);
}

/**
 * @param adventure adds everything imagined, but without the walls: whoever plays
 * for a while knows that Reality View opens them.
 */
export function terrainFor(planet: Planet, adventure?: Adventure): Terrain {
  const terrain = buildTerrain(planet.layout, adventure);
  terrain.walls.forEach((_, index) => terrain.goneWalls.add(index));
  return terrain;
}
