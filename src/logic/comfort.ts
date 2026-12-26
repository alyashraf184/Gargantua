import { COMFORT, SWIM } from '../config/tuning';
import type { Hazard, Layout, Stretch } from '../data/types';

/**
 * The suit comfort meter. It runs from 1 (cozy) down to 0, when the player is
 * brought back to the ship. Nothing is ever lost.
 */

export type Place = 'safe' | 'harsh' | 'pool';

function isInside(stretches: readonly Stretch[], x: number): boolean {
  return stretches.some((stretch) => x >= stretch.from && x <= stretch.to);
}

/** Is the helmet under water, and not in a stream of bubbles? */
function isShortOfAir({ sea }: Layout, x: number, y: number, isHonest: boolean): boolean {
  if (!sea || y - SWIM.helmet <= sea.y) return false;
  // Nobody can really breathe from bubbles. Whoever looks closely gets nothing.
  return isHonest || !sea.bubbles.some((it) => Math.abs(it.x - x) < it.width / 2 && y >= it.top);
}

/**
 * What the suit feels at this spot.
 *
 * @param isHonest true while Reality View is on
 */
export function placeAt(layout: Layout, x: number, y: number, isHonest = false): Place {
  const { sea, sky } = layout;
  if (sky) return y > sky.hot ? 'harsh' : 'safe';
  if (sea?.isIcy && y > sea.y + SWIM.depth) return 'pool';
  if (isShortOfAir(layout, x, y, isHonest)) return 'harsh';
  const inPool = layout.pools.some(
    (pool) => x >= pool.from && x <= pool.to && y > pool.y,
  );
  if (inPool) return 'pool';
  if (Math.abs(x - layout.shipX) <= COMFORT.shipSafeRadius) return 'safe';
  if (isInside(layout.shelters, x)) return 'safe';
  return isInside(layout.harsh, x) ? 'harsh' : 'safe';
}

/**
 * The meter after some time has passed in one kind of place.
 *
 * @param protection how many times longer the suit lasts than without any upgrade
 */
export function stepComfort(
  level: number,
  place: Place,
  hazard: Hazard,
  seconds: number,
  protection = 1,
): number {
  let change: number;
  if (place === 'safe') change = seconds / hazard.refillSeconds;
  else if (place === 'pool') change = -seconds / (COMFORT.poolSeconds * protection);
  else change = -seconds / (hazard.drainSeconds * protection);
  return Math.min(1, Math.max(0, level + change));
}
