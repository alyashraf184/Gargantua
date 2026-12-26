import { SWIM } from '../config/tuning';
import type { Block, Layout, Ledge, Sky } from '../data/types';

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

/** A wall that stands on the ground, with air on both sides. */
export interface Wall {
  /** Its left side. */
  x: number;
  width: number;
  top: number;
  bottom: number;
}

/** What an adventure adds to the land. */
export interface TerrainExtras {
  /** More ledges. Their numbers follow after the ones of the layout. */
  ledges?: readonly Ledge[];
  walls?: readonly Wall[];
}

/** Answers questions about the shape of the land. It draws nothing. */
export class Terrain {
  readonly width: number;
  readonly height: number;
  readonly ledges: readonly Ledge[];
  readonly cliffs: readonly Cliff[];
  readonly walls: readonly Wall[];
  readonly blocks: readonly Block[];
  /** Height of the water, if there is any. */
  readonly sea: number | undefined;
  /** Only where there is no ground at all. */
  readonly sky: Sky | undefined;
  /** Ledges and walls that are not there right now, by number. */
  readonly goneLedges = new Set<number>();
  readonly goneWalls = new Set<number>();
  private readonly slopes: readonly Slope[];
  private readonly rolling: boolean;

  constructor(layout: Layout, { ledges = [], walls = [] }: TerrainExtras = {}) {
    this.width = layout.width;
    this.height = layout.height;
    this.blocks = layout.blocks ?? [];
    this.sea = layout.sea?.y;
    this.sky = layout.sky;
    // You can stand on top of a block. Its number comes after all the others.
    this.ledges = [...layout.ledges, ...ledges, ...this.blocks];
    this.walls = walls;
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

  /** Where things stand at this x: on the ground, or on a deck in the sky. */
  groundY(x: number): number {
    const deck = this.sky && this.blocks.find((it) => it.isDeck && isOverLedge(it, x));
    return deck?.y ?? this.floorY(x);
  }

  /**
   * Height of the ground at this x. Exactly on a cliff, the right side counts. In a
   * sky without ground, this is the end of the world, far below everything.
   */
  floorY(x: number): number {
    const { x0, y0, x1, y1 } = this.slopeAt(x);
    let t = Math.min(1, Math.max(0, (x - x0) / (x1 - x0)));
    // This curve starts and ends flat, which turns sharp corners into soft hills.
    if (this.rolling) t = t * t * (3 - 2 * t);
    return y0 + (y1 - y0) * t;
  }

  /** True if somebody swims in the water or flies in thick air right now. */
  carries({ y, standingOn }: { y: number; standingOn: 'ground' | number | null }): boolean {
    return this.sky ? standingOn === null : this.isDeep(y);
  }

  /** True if the water carries somebody whose boots are at this height. */
  isDeep(y: number): boolean {
    return this.sea !== undefined && y > this.sea + SWIM.depth;
  }

  /** Nobody can swim or fly higher than this. At the surface of water, the head is in the air. */
  get floatLine(): number {
    return this.sky ? this.sky.top : (this.sea ?? Infinity) + SWIM.floatDepth;
  }

  /** Close to the surface, the air in the suit is enough to bring you back up. */
  isLifting(y: number): boolean {
    return this.sea !== undefined && y > this.floatLine && y < this.floatLine + SWIM.risesFrom;
  }

  /** Can somebody whose boots are at this height jump out of the water? */
  canLeapFrom(y: number): boolean {
    return this.isDeep(y) && y <= this.floatLine + SWIM.leapReach;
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
