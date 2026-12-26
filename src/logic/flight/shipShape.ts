import { HULL } from '../../config/flightTuning';
import type { Point } from '../lens';

/** Free space between the ship and something round. Below zero, they touch. */
export function gapTo(ship: Point, x: number, y: number, radius: number): number {
  // The closest spot on the line through the middle of the ship.
  const along = Math.max(-HULL.halfLength, Math.min(HULL.halfLength, x - ship.x));
  return Math.hypot(x - ship.x - along, y - ship.y) - radius - HULL.radius;
}
