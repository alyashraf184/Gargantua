import { COMFORT } from '../config/tuning';
import type { Hazard, Layout, Stretch } from '../data/types';

/**
 * The suit comfort meter. It runs from 1 (cozy) down to 0, when the player is
 * brought back to the ship. Nothing is ever lost.
 */

export type Place = 'safe' | 'harsh' | 'pool';

function isInside(stretches: readonly Stretch[], x: number): boolean {
  return stretches.some((stretch) => x >= stretch.from && x <= stretch.to);
}

/** What the suit feels at this spot. */
export function placeAt(layout: Layout, x: number, y: number): Place {
  const inPool = layout.pools.some(
    (pool) => x >= pool.from && x <= pool.to && y > pool.y,
  );
  if (inPool) return 'pool';
  if (Math.abs(x - layout.shipX) <= COMFORT.shipSafeRadius) return 'safe';
  if (isInside(layout.shelters, x)) return 'safe';
  return isInside(layout.harsh, x) ? 'harsh' : 'safe';
}

/** The meter after some time has passed in one kind of place. */
export function stepComfort(
  level: number,
  place: Place,
  hazard: Hazard,
  seconds: number,
): number {
  let change: number;
  if (place === 'safe') change = seconds / hazard.refillSeconds;
  else if (place === 'pool') change = -seconds / COMFORT.poolSeconds;
  else change = -seconds / hazard.drainSeconds;
  return Math.min(1, Math.max(0, level + change));
}
