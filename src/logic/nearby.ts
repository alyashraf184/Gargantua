import { MOVE, SCAN, SHIP, TEA } from '../config/tuning';
import { campOf, type Camp } from '../data/camps';
import type { Planet, ScanTarget } from '../data/types';
import type { Terrain } from './terrain';

/** Something the player can hold the key for. */
export type Nearby =
  | { kind: 'target'; target: ScanTarget }
  | { kind: 'ship' }
  /** One of Lima's camps. Two cushions, and one of them is for you. */
  | { kind: 'camp'; camp: Camp };

/** Height of the spot from which a target is scanned. */
export function targetY(target: ScanTarget, terrain: Terrain): number {
  return target.y ?? terrain.groundY(target.x);
}

/** The closest thing within reach of someone standing at x, y. */
export function findNearby(
  planet: Planet,
  terrain: Terrain,
  x: number,
  y: number,
): Nearby | undefined {
  let best: Nearby | undefined;
  let bestDistance = Infinity;
  const consider = (item: Nearby, distance: number, reach: number): void => {
    if (distance <= reach && distance < bestDistance) {
      best = item;
      bestDistance = distance;
    }
  };

  for (const target of planet.targets) {
    // Something far above or below you is not near, even at the same x.
    if (Math.abs(targetY(target, terrain) - y) > SCAN.reachUpAndDown) continue;
    consider({ kind: 'target', target }, Math.abs(target.x - x), SCAN.reach);
  }
  const { shipX } = planet.layout;
  if (Math.abs(terrain.groundY(shipX) - y) <= SCAN.reachUpAndDown) {
    consider({ kind: 'ship' }, Math.abs(shipX - x), SHIP.reach);
  }
  const camp = campOf(planet.id);
  if (camp && Math.abs(terrain.groundY(camp.x) - y) <= TEA.stepsUp) {
    consider({ kind: 'camp', camp }, Math.abs(camp.x - x), TEA.reach);
  }
  return best;
}

/** Is there a wall right ahead or behind that can only be passed by jumping? */
export function isAtStep(terrain: Terrain, x: number, y: number): boolean {
  return terrain.cliffs.some((cliff) => {
    const ahead = cliff.highSide === 'right' ? cliff.x - x : x - cliff.x;
    const isInFront = ahead > 0 && ahead < SCAN.reach * 1.5;
    const startsHere = Math.abs(cliff.bottom - y) < 40;
    return isInFront && startsHere && cliff.bottom - cliff.top > MOVE.stepUp;
  });
}
