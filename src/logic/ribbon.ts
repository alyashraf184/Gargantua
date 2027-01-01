import type { Point } from './lens';

/** One place on a ribbon, and how bright it is there. */
export interface Knot extends Point {
  light: number;
}

/** The same place, and which way is straight across the ribbon. Its length already fits the corner. */
export interface Cross extends Knot {
  acrossX: number;
  acrossY: number;
}

/** In a sharp corner, the outside would shoot far away. It never gets longer than this. */
const LONGEST_CORNER = 1.6;

/**
 * Turns a row of points into a ribbon without gaps. Two neighbors share the same edge, so
 * nothing overlaps, and nothing glows twice. That is why it looks like one line.
 */
export function ribbonThrough(knots: readonly Knot[]): Cross[] {
  const row = knots.filter((knot, i) => i === 0 || Math.hypot(knot.x - knots[i - 1].x, knot.y - knots[i - 1].y) > 0.01);
  const sides = row.slice(1).map((knot, i) => {
    const [dx, dy] = [knot.x - row[i].x, knot.y - row[i].y];
    const long = Math.hypot(dx, dy) || 1;
    return { x: -dy / long, y: dx / long };
  });
  return row.map((knot, i) => {
    const before = sides[i - 1] ?? sides[i] ?? { x: 0, y: 1 };
    const after = sides[i] ?? before;
    const [x, y] = [before.x + after.x, before.y + after.y];
    const long = Math.hypot(x, y) || 1;
    const middle = { x: x / long, y: y / long };
    const stretch = Math.min(LONGEST_CORNER, 1 / Math.max(0.2, middle.x * after.x + middle.y * after.y));
    return { ...knot, acrossX: middle.x * stretch, acrossY: middle.y * stretch };
  });
}
