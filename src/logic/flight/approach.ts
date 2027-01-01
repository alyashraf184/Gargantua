import { clamp01 } from '../ease';
import type { Point } from '../lens';

/**
 * How the planet comes closer. There is only one number: how far away it still is. Everything
 * else follows from that, just like in real life. So nothing ever jumps, and it gets bigger faster
 * and faster, until the ship brakes.
 */

/** After the last rock, the ship glides on for this many pixels while it brakes. */
export const GLIDES_ON = 400;
/** One pixel of the way brings the planet this much closer. At the very end, it is 1 away. */
const CLOSER = 0.0062;

/** Where the planet and its star are at the beginning, far ahead, and where they end up. */
const PLANET = { far: { x: 1196, y: 398 }, near: { x: 1016, y: 424 }, radius: 322, smallest: 5 } as const;
const STAR = { far: { x: 1142, y: 312 }, near: { x: 786, y: 150 }, size: [0.3, 1] } as const;

export interface Approach {
  planet: Point & { radius: number };
  /** `size` is compared with how big the star is at the end. */
  star: Point & { size: number };
  /** 0 is far away, and 1 is right in front of it. */
  nearness: number;
}

/**
 * @param distance how far the ship has come. After the arrival, it goes on for a bit
 * @param length how long the way is
 */
export function approachAt(distance: number, length: number): Approach {
  const left = Math.max(0, length + GLIDES_ON - distance);
  const nearness = 1 / (1 + CLOSER * left);
  const place = (far: Point, near: Point, share: number): Point => ({
    x: far.x + (near.x - far.x) * share,
    y: far.y + (near.y - far.y) * share,
  });
  const [small, big] = STAR.size;
  return {
    planet: { ...place(PLANET.far, PLANET.near, nearness ** 0.85), radius: Math.max(PLANET.smallest, PLANET.radius * nearness) },
    star: { ...place(STAR.far, STAR.near, nearness ** 0.7), size: small + (big - small) * nearness ** 0.7 },
    nearness,
  };
}

/* ---------- the ship ---------- */

/** The ship swings around in a wide curve, below the words, and then it flies toward the planet. */
const ORBIT = { seconds: 5.6, first: { x: 330, y: 150 }, below: { x: 800, y: 664 }, goal: { x: 1092, y: 356 }, lowest: 560, size: 0.13 } as const;

export interface OrbitShot extends Point {
  /** In radians. 0 is to the right, and below zero is up. */
  heading: number;
  /** Compared with its usual size. */
  size: number;
}

/**
 * @param from where the ship was when it arrived, in the picture
 * @param seconds since then
 */
export function orbitAt(from: Point, seconds: number): OrbitShot {
  // It starts with the speed that it has, and gets slower the farther it is away.
  const t = 1 - (1 - clamp01(seconds / ORBIT.seconds)) ** 1.9;
  const first = { x: from.x + ORBIT.first.x, y: Math.min(ORBIT.lowest, from.y + ORBIT.first.y * clamp01((ORBIT.lowest - from.y) / 300)) };
  const corners = [from, first, ORBIT.below, ORBIT.goal];
  const u = 1 - t;
  const along = (pick: 'x' | 'y'): number =>
    u ** 3 * corners[0][pick] + 3 * u * u * t * corners[1][pick] + 3 * u * t * t * corners[2][pick] + t ** 3 * corners[3][pick];
  const turning = (pick: 'x' | 'y'): number =>
    3 * u * u * (corners[1][pick] - corners[0][pick]) + 6 * u * t * (corners[2][pick] - corners[1][pick]) + 3 * t * t * (corners[3][pick] - corners[2][pick]);
  return {
    x: along('x'),
    y: along('y'),
    heading: Math.atan2(turning('y'), turning('x')),
    size: 1 - (1 - ORBIT.size) * t ** 1.5,
  };
}
