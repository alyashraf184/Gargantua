import type { Layout, Ledge } from '../data/types';

/** A piece of ground between two corners. Never vertical. */
interface Slope {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** A vertical wall, made by two corners with the same x. */
export interface Cliff {
  x: number;
  /** y of the upper edge. Remember that y grows downward. */
  top: number;
  bottom: number;
  /** Which side of the wall is the high ground. */
  highSide: 'left' | 'right';
}

/** Answers questions about the shape of the land. It draws nothing. */
export class Terrain {
  readonly width: number;
  readonly height: number;
  readonly ledges: readonly Ledge[];
  readonly cliffs: readonly Cliff[];
  private readonly slopes: readonly Slope[];
  private readonly rolling: boolean;

  constructor(layout: Layout) {
    this.width = layout.width;
    this.height = layout.height;
    this.ledges = layout.ledges;
    this.rolling = layout.ground === 'rolling';

    const slopes: Slope[] = [];
    const cliffs: Cliff[] = [];
    for (let i = 1; i < layout.corners.length; i++) {
      const [x0, y0] = layout.corners[i - 1];
      const [x1, y1] = layout.corners[i];
      if (x1 > x0) {
        slopes.push({ x0, y0, x1, y1 });
      } else if (y0 !== y1) {
        cliffs.push({
          x: x0,
          top: Math.min(y0, y1),
          bottom: Math.max(y0, y1),
          highSide: y0 < y1 ? 'left' : 'right',
        });
      }
    }
    this.slopes = slopes;
    this.cliffs = cliffs;
  }

  /** Height of the ground at this x. Exactly on a cliff, the right side counts. */
  groundY(x: number): number {
    const { x0, y0, x1, y1 } = this.slopeAt(x);
    let t = Math.min(1, Math.max(0, (x - x0) / (x1 - x0)));
    // This curve starts and ends flat, which turns sharp corners into soft hills.
    if (this.rolling) t = t * t * (3 - 2 * t);
    return y0 + (y1 - y0) * t;
  }

  /** The highest thing to stand on at or below a height. Used to place objects. */
  surfaceBelow(x: number, y: number): number {
    let best = this.groundY(x);
    for (const ledge of this.ledges) {
      if (!isOverLedge(ledge, x)) continue;
      const top = ledgeY(ledge, x);
      if (top >= y - 1 && top < best) best = top;
    }
    return best;
  }

  private slopeAt(x: number): Slope {
    // Halve the search range until one piece of ground is left.
    let low = 0;
    let high = this.slopes.length - 1;
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if (this.slopes[middle].x0 <= x) low = middle;
      else high = middle - 1;
    }
    return this.slopes[low];
  }
}

/** Height of a ledge at this x. */
export function ledgeY(ledge: Ledge, x: number): number {
  const t = Math.min(1, Math.max(0, (x - ledge.x) / ledge.width));
  return ledge.y - (ledge.rise ?? 0) * t;
}

export function isOverLedge(ledge: Ledge, x: number, margin = 0): boolean {
  return x >= ledge.x - margin && x <= ledge.x + ledge.width + margin;
}
