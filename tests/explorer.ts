import type { Planet } from '../src/data/types';
import { placeAt, stepComfort, type Place } from '../src/logic/comfort';
import { createWalker, stepWalker, type Walker } from '../src/logic/walker';
import { bodyFor, terrainFor, TICK } from './helpers';

/**
 * A robot that explores a whole planet with the game's own movement code.
 *
 * Starting at the ship, it tries many walks and jumps from every spot it can
 * stand on, and writes down where each one ends. The result is a map of all the
 * places a player can get to, and of how to get back.
 */

/** Spots closer together than this count as the same spot. */
const SPOT_SIZE = 10;

export interface Move {
  direction: -1 | 1;
  /** Ticks of running before the jump. Undefined means just walk. */
  runUp?: number;
  /** Ticks the direction key is held after takeoff. */
  hold?: number;
  /** Press the other way after letting go, to land more precisely. */
  brake?: boolean;
}

export const MOVES: readonly Move[] = ([-1, 1] as const).flatMap((direction) => [
  { direction },
  ...[0, 30].flatMap((runUp) =>
    [18, 45, 400].flatMap((hold) =>
      [false, true].map((brake) => ({ direction, runUp, hold, brake })),
    ),
  ),
]);

export interface Step {
  move: Move;
  to: string;
  /** How long the move spends in which kind of place. */
  exposure: { place: Place; seconds: number }[];
}

export interface Spot {
  x: number;
  y: number;
  steps: Step[];
}

export interface Exploration {
  start: string;
  spots: Map<string, Spot>;
}

export function keyOf({ standingOn, x }: Pick<Walker, 'standingOn' | 'x'>): string {
  return `${standingOn}:${Math.round(x / SPOT_SIZE)}`;
}

/** @param clumsy jump only 80% as high and walk a bit slower, to check that levels are forgiving. */
export function explore(planet: Planet, clumsy = false): Exploration {
  const terrain = terrainFor(planet);
  const perform = moverOn(planet, clumsy);
  const first = createWalker(terrain, planet.layout.shipX);
  const start = keyOf(first);
  const spots = new Map<string, Spot>([[start, { x: first.x, y: first.y, steps: [] }]]);
  const queue: { key: string; walker: Walker }[] = [{ key: start, walker: first }];

  for (let next = queue.pop(); next; next = queue.pop()) {
    const spot = spots.get(next.key);
    for (const move of MOVES) {
      const walker = { ...next.walker };
      const exposure = perform(move, walker);
      if (!exposure) continue;
      const key = keyOf(walker);
      spot?.steps.push({ move, to: key, exposure });
      if (!spots.has(key)) {
        spots.set(key, { x: walker.x, y: walker.y, steps: [] });
        queue.push({ key, walker });
      }
    }
  }
  return { start, spots };
}

/** Does one move until the walker stands still again. It changes the walker in place. */
export type Mover = (move: Move, walker: Walker) => Step['exposure'] | null;

export function moverOn(planet: Planet, clumsy = false): Mover {
  const terrain = terrainFor(planet);
  const body = bodyFor(planet);
  if (clumsy) {
    body.gravity /= 0.8;
    body.walkSpeed *= 0.92;
  }
  return (move, walker) => {
    const exposure: Step['exposure'] = [];
    const fromX = walker.x;
    let releasedAt = -1;
    for (let tick = 0; tick < 2400; tick++) {
      const jump = tick === move.runUp;
      const keepGoing = isStillGoing(move, walker, tick, fromX);

      let direction: -1 | 0 | 1 = 0;
      if (releasedAt < 0 && keepGoing) direction = move.direction;
      else if (releasedAt < 0) releasedAt = tick;
      if (direction === 0 && move.brake && walker.vx * move.direction > 20) {
        direction = move.direction === 1 ? -1 : 1;
      }

      stepWalker(walker, { direction, jump, holdsJump: true }, body, terrain, TICK);
      const place = placeAt(planet.layout, walker.x, walker.y);
      const last = exposure.at(-1);
      if (last?.place === place) last.seconds += TICK;
      else exposure.push({ place, seconds: TICK });

      const isResting = walker.standingOn !== null && walker.vx === 0;
      if (releasedAt >= 0 && isResting && tick > releasedAt) return exposure;
    }
    return null;
  };
}

/** Should the direction key still be held? */
function isStillGoing(move: Move, walker: Walker, tick: number, fromX: number): boolean {
  if (move.runUp === undefined || move.hold === undefined) {
    return Math.abs(walker.x - fromX) < SPOT_SIZE && tick < 60;
  }
  const hasLanded = tick > move.runUp && walker.standingOn !== null;
  return tick < move.runUp + move.hold && !hasLanded;
}

/** Every spot from which the robot can walk back to the ship. */
export function spotsWithWayBack({ start, spots }: Exploration): Set<string> {
  const comingFrom = new Map<string, string[]>();
  for (const [key, spot] of spots) {
    for (const step of spot.steps) {
      const list = comingFrom.get(step.to) ?? [];
      list.push(key);
      comingFrom.set(step.to, list);
    }
  }
  const good = new Set([start]);
  const queue = [start];
  for (let key = queue.pop(); key !== undefined; key = queue.pop()) {
    for (const previous of comingFrom.get(key) ?? []) {
      if (!good.has(previous)) {
        good.add(previous);
        queue.push(previous);
      }
    }
  }
  return good;
}

/**
 * The best suit comfort the player can still have at each spot, if they rest in
 * safe places on the way. Spots that cannot be reached in time are missing.
 */
export function bestComfort(planet: Planet, { start, spots }: Exploration): Map<string, number> {
  const best = new Map([[start, 1]]);
  const queue = [start];
  for (let key = queue.pop(); key !== undefined; key = queue.pop()) {
    const spot = spots.get(key);
    if (!spot) continue;
    const restingPlace = placeAt(planet.layout, spot.x, spot.y);
    const level = restingPlace === 'safe' ? 1 : (best.get(key) ?? 0);
    for (const step of spot.steps) {
      let now = level;
      for (const { place, seconds } of step.exposure) {
        now = stepComfort(now, place, planet.hazard, seconds);
        if (now === 0) break;
      }
      if (now > (best.get(step.to) ?? 0) + 0.01) {
        best.set(step.to, now);
        queue.push(step.to);
      }
    }
  }
  return best;
}
