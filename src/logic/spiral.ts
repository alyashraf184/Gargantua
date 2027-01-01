import { clamp01, ramp } from './ease';

/**
 * The shape that the nine lights of Lima make in the sky: a path that winds around one dark
 * spot, as water does around a drain. The first light is on the outside, and every light is a
 * bit closer to the middle. In the middle, there is nothing. All nine point to it.
 *
 * All lengths are in the units of the drawing, which is 180 wide and 148 tall.
 */

export interface Spot {
  x: number;
  y: number;
}

export const PICTURE = { x: 14, y: -10, width: 180, height: 148 } as const;
/** The empty place that all of them point to. */
export const HEART: Spot = { x: 105, y: 65 };

const LIGHTS = 9;
/** Where the path ends, right at the edge of the dark. Counted in lights, and the last light is number 8. */
export const PATH_END = 10.6;
/** From the middle to the first light, and to the end of the path. */
const REACH = { first: 79, end: 9 };
/** The first light is on the left, and from there it goes around like the hand of a clock. In degrees. */
const TURNS = { from: 176, perLight: 63 };
/** We look at it from the side, like at a plate on a table. And the table leans a little. */
const TILT = { flat: 0.66, lean: -0.3 };

/** How far from the middle the path is here. 1 is the first light. */
const closeness = (at: number): number => 1 - (at / PATH_END) ** 0.92;

/** A place on the path. 0 is the first light, 1 the second one, and everything between them is possible. */
export function onSpiral(at: number): Spot {
  const turn = ((TURNS.from + at * TURNS.perLight) * Math.PI) / 180;
  const far = REACH.end + (REACH.first - REACH.end) * closeness(at);
  const [x, y] = [Math.cos(turn) * far, Math.sin(turn) * far * TILT.flat];
  return {
    x: HEART.x + x * Math.cos(TILT.lean) - y * Math.sin(TILT.lean),
    y: HEART.y + x * Math.sin(TILT.lean) + y * Math.cos(TILT.lean),
  };
}

/** Where the nine lights stand, in the order of the journey. */
export const LIGHT_PLACES: readonly Spot[] = Array.from({ length: LIGHTS }, (_, index) => onSpiral(index));

/** The lights further in are a bit smaller, as if they were further away. */
export const lightSize = (index: number): number => 1 - 0.38 * clamp01(index / (LIGHTS - 1));

/** Points along the path from one place to another, close enough to look round. */
export function alongSpiral(from: number, to: number, steps = 14): Spot[] {
  return Array.from({ length: steps + 1 }, (_, step) => onSpiral(from + ((to - from) * step) / steps));
}

/** How clearly the path can be seen here. It fades where it ends in the dark. */
export const pathLight = (at: number): number => 1 - 0.85 * ramp(at, LIGHTS - 1, PATH_END);
