import { GRIP, MOVE } from '../src/config/tuning';
import type { Planet } from '../src/data/types';
import { relativeGravity } from '../src/logic/gravity';
import { Terrain } from '../src/logic/terrain';
import { createBody, type WalkerBody } from '../src/logic/walker';

export const TICK = 1 / MOVE.ticksPerSecond;

export function gravityOf(planet: Planet): number {
  return relativeGravity(planet.massEarths.value, planet.radiusEarths.value);
}

export function bodyFor(planet: Planet): WalkerBody {
  return createBody(gravityOf(planet), GRIP[planet.terrain]);
}

export function terrainFor(planet: Planet): Terrain {
  return new Terrain(planet.layout);
}
