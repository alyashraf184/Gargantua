import type { LightPath } from '../data/types';

/**
 * The shapes of the golden paths. None of them was invented: each one is a curve that
 * somebody has really measured. Only their size is ours.
 */

export interface CurvePoint {
  x: number;
  y: number;
}

export interface Curve {
  readonly path: LightPath;
  readonly points: readonly CurvePoint[];
  /** How far each point is from the first one, measured along the curve. */
  readonly along: readonly number[];
  readonly length: number;
  readonly isLoop: boolean;
}

/** A place on a curve, and the way in which it goes on from there. */
export interface CurveSpot extends CurvePoint {
  dx: number;
  dy: number;
}

/** Room between two points, in pixels. */
const STEP = 7;

/** The orbit of TRAPPIST-1 e is so close to a circle that nobody could see the difference. */
const ECCENTRICITY = 0.006;

/** Stars look darker at their edge. These two numbers describe that for a small red star. */
const LIMB = [0.3, 0.25] as const;
/** How far from the middle of the star the planet passes, compared with its radius. */
const PASSES_AT = 0.19;
/** The chart begins and ends this many star radii before and after the middle. */
const CHART = 1.95;
/** A telescope collects light for a while. That makes the edges of the dip soft. */
const EXPOSURE = 0.34;

/** How much light is missing while a small planet is at this place in front of the star. 1 is the most. */
export function dimmingAt(place: number): number {
  const steps = 90;
  let sum = 0;
  for (let i = 0; i < steps; i++) sum += brightnessAt(place + ((i + 0.5) / steps - 0.5) * 2 * EXPOSURE);
  return sum / steps / brightnessAt(0);
}

function brightnessAt(place: number): number {
  const fromMiddle = Math.hypot(place, PASSES_AT);
  if (fromMiddle >= 1) return 0;
  const slant = 1 - Math.sqrt(1 - fromMiddle ** 2);
  return 1 - LIMB[0] * slant - LIMB[1] * slant ** 2;
}

/** The chart of a flare begins this long before its brightest moment, and ends this long after it. */
const FLARE = { from: -1.12, to: 4.9 };

/**
 * How bright a flare is. The unit of time is how long it stays above half of its strength.
 *
 * Quick up and slow down: this is the average shape of 885 flares of another small red
 * star (Davenport and others, 2014).
 */
export function flareAt(time: number): number {
  if (time <= -1) return 0;
  if (time <= 0) return Math.max(0, 1 + 1.941 * time - 0.175 * time ** 2 - 2.246 * time ** 3 - 1.125 * time ** 4);
  return 0.689 * Math.exp(-1.6 * time) + 0.303 * Math.exp(-0.2783 * time);
}

function pointsOf({ shape, x, y, width, height }: LightPath): CurvePoint[] {
  if (shape === 'orbit') {
    // The star stands in one of the two focus points. For an orbit like this, that is nearly the middle.
    const count = Math.round((Math.PI * width) / STEP);
    const across = width / 2;
    const up = across * Math.sqrt(1 - ECCENTRICITY ** 2);
    return Array.from({ length: count + 1 }, (_, i) => {
      const angle = (i / count) * Math.PI * 2;
      return { x: x + Math.cos(angle) * across, y: y + Math.sin(angle) * up };
    });
  }
  // More points than needed, because the curve is longer than it is wide.
  const count = Math.round((width + height * 2) / STEP);
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count;
    const level =
      shape === 'transit' ? dimmingAt((t * 2 - 1) * CHART) : -flareAt(FLARE.from + (FLARE.to - FLARE.from) * t);
    return { x: x + width * t, y: y + level * height };
  });
}

export function curveOf(path: LightPath): Curve {
  const points = pointsOf(path);
  const along = [0];
  for (let i = 1; i < points.length; i++) {
    along.push(along[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  }
  return { path, points, along, length: along[along.length - 1], isLoop: path.shape === 'orbit' };
}

/** @param distance along the curve. On a loop, it can go around as often as you like. */
export function spotOn({ points, along, length, isLoop }: Curve, distance: number): CurveSpot {
  const at = isLoop ? ((distance % length) + length) % length : Math.min(length, Math.max(0, distance));
  let low = 0;
  let high = along.length - 1;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (along[middle] <= at) low = middle;
    else high = middle;
  }
  const [from, to] = [points[low], points[high]];
  const size = along[high] - along[low];
  const share = (at - along[low]) / size;
  return {
    x: from.x + (to.x - from.x) * share,
    y: from.y + (to.y - from.y) * share,
    dx: (to.x - from.x) / size,
    dy: (to.y - from.y) / size,
  };
}

/** The closest place on the curve, if it is within reach. */
export function closestOn(
  { points, along }: Curve,
  x: number,
  y: number,
  reach: number,
): { distance: number; away: number } | undefined {
  let best: { distance: number; away: number } | undefined;
  for (let i = 1; i < points.length; i++) {
    const [from, to] = [points[i - 1], points[i]];
    if (Math.abs(from.x - x) > reach + STEP * 3 || Math.abs(from.y - y) > reach + STEP * 3) continue;
    const size = along[i] - along[i - 1];
    const share = Math.min(1, Math.max(0, ((x - from.x) * (to.x - from.x) + (y - from.y) * (to.y - from.y)) / size ** 2));
    const away = Math.hypot(from.x + (to.x - from.x) * share - x, from.y + (to.y - from.y) * share - y);
    if (away <= reach && away < (best?.away ?? Infinity)) best = { distance: along[i - 1] + size * share, away };
  }
  return best;
}
