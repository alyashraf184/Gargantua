/** A line that carries you. In the truth, these are the orbits and curves that were really measured. */

export interface Point {
  x: number;
  y: number;
}

export interface Rail {
  readonly points: readonly Point[];
  /** How far each point is from the beginning, measured along the line. */
  readonly along: readonly number[];
  readonly length: number;
  readonly isLoop: boolean;
  /** Only for an orbit: its star, and half of its longest width. */
  readonly orbit?: { star: Point; half: number };
  readonly box: { left: number; right: number; top: number; bottom: number };
}

/** A place on a line, and the direction in which the line goes on from there. */
export interface Spot extends Point {
  dx: number;
  dy: number;
}

function railThrough(points: readonly Point[], isLoop: boolean, orbit?: Rail['orbit']): Rail {
  const along = [0];
  for (let i = 1; i < points.length; i++) {
    along.push(along[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  }
  const [xs, ys] = [points.map(({ x }) => x), points.map(({ y }) => y)];
  const box = { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
  return { points, along, length: along[along.length - 1], isLoop, box, ...(orbit && { orbit }) };
}

/** A smooth line through all of these points. */
export function curve(corners: readonly (readonly [x: number, y: number])[]): Rail {
  const points: Point[] = [];
  const at = (i: number): readonly [number, number] => corners[Math.max(0, Math.min(corners.length - 1, i))];
  for (let i = 0; i < corners.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const steps = Math.max(2, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 9));
    for (let k = 0; k < steps; k++) points.push({ x: smooth(a[0], b[0], c[0], d[0], k / steps), y: smooth(a[1], b[1], c[1], d[1], k / steps) });
  }
  const [x, y] = at(corners.length - 1);
  points.push({ x, y });
  return railThrough(points, false);
}

/** The usual way to draw a soft line through points (Catmull and Rom, 1974). */
function smooth(a: number, b: number, c: number, d: number, t: number): number {
  return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
}

/** @param side on which side of the middle the star is. An orbit is never exactly round its middle. */
export function orbit(middle: Point, across: number, up: number, side: -1 | 1): Rail {
  const count = Math.round((across + up) * 0.36);
  const points = Array.from({ length: count + 1 }, (_, i) => {
    const angle = (i / count) * Math.PI * 2;
    return { x: middle.x + Math.cos(angle) * across, y: middle.y + Math.sin(angle) * up };
  });
  const away = Math.sqrt(Math.max(0, across * across - up * up));
  return railThrough(points, true, { star: { x: middle.x + side * away, y: middle.y }, half: across });
}

/** The same line, further to the right. */
export function moved(rail: Rail, by: number): Rail {
  const { points, box, orbit: around } = rail;
  return {
    ...rail,
    points: points.map(({ x, y }) => ({ x: x + by, y })),
    box: { ...box, left: box.left + by, right: box.right + by },
    ...(around && { orbit: { ...around, star: { ...around.star, x: around.star.x + by } } }),
  };
}

export function spotAt(rail: Rail, distance: number): Spot {
  const { points, along, length, isLoop } = rail;
  const at = isLoop ? ((distance % length) + length) % length : Math.max(0, Math.min(length, distance));
  let [low, high] = [0, along.length - 1];
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (along[middle] <= at) low = middle;
    else high = middle;
  }
  const [from, to] = [points[low], points[high]];
  const size = along[high] - along[low] || 1;
  const share = (at - along[low]) / size;
  const [dx, dy] = [(to.x - from.x) / size, (to.y - from.y) / size];
  return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share, dx, dy };
}

/** The closest place on the line, if it is close enough. */
export function closestOn(rail: Rail, x: number, y: number, reach: number): { distance: number; away: number } | undefined {
  const { box, points, along } = rail;
  if (x < box.left - reach || x > box.right + reach || y < box.top - reach || y > box.bottom + reach) return undefined;
  let best = { distance: 0, away: Infinity };
  for (let i = 0; i < points.length - 1; i++) {
    const [from, to] = [points[i], points[i + 1]];
    if (Math.abs(from.x - x) > reach + 24 || Math.abs(from.y - y) > reach + 24) continue;
    const size = along[i + 1] - along[i];
    const share = Math.max(0, Math.min(1, ((x - from.x) * (to.x - from.x) + (y - from.y) * (to.y - from.y)) / (size * size)));
    const away = Math.hypot(from.x + (to.x - from.x) * share - x, from.y + (to.y - from.y) * share - y);
    if (away < best.away) best = { distance: along[i] + size * share, away };
  }
  return best.away <= reach ? best : undefined;
}
