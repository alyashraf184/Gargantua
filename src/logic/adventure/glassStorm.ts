import { BODY, GLASS } from '../../config/adventureTuning';
import type { GlassPlan } from '../../data/adventure';
import type { Block } from '../../data/types';
import type { Terrain } from '../terrain';
import type { Walker } from '../walker';
import { Rhythm } from './rhythm';

/** Many small grains of glass that the storm blows sideways, one behind the other. */
export interface GlassLine {
  readonly y: number;
  readonly from: number;
  /** It ends at the first thing in its way. */
  readonly to: number;
  /** Seconds until it flies. Until then, a thin light shows where. Below zero, it is on its way. */
  left: number;
  /** True if there could really be glass like this. Then it also hurts in Reality View. */
  readonly isReal: boolean;
}

/** Which glass flies right now. */
export interface Hail {
  /** How many times as often as in an ordinary storm. */
  pace: number;
  isReal: boolean;
}

/** What happened in one tick. */
export interface GlassNews {
  /** True if a line has just started to fly. */
  flies: boolean;
  /** The line that hits somebody right now. */
  hit: GlassLine | undefined;
}

/** The first and the last grain of a line that is on its way. */
export function grainsOf({ from, left }: GlassLine): { head: number; tail: number } {
  const head = from - left * GLASS.speed;
  return { head, tail: head - GLASS.length };
}

/** A storm that comes again and again, and blows glass through the sky. */
export class GlassStorm {
  /** When it comes, and when it is over. */
  readonly rhythm: Rhythm;
  readonly lines: GlassLine[] = [];
  /** How much of the wind has already arrived, from 0 to 1. */
  strength = 0;
  private untilNext: number = GLASS.every[0];

  constructor(
    private readonly plan: GlassPlan,
    private readonly terrain: Terrain,
    private readonly random: () => number,
  ) {
    this.rhythm = new Rhythm(plan, GLASS);
  }

  /** How hard the wind pushes somebody with their feet at this spot. */
  pushAt(x: number, y: number): number {
    return this.strength === 0 || this.covers(x, y) ? 0 : this.plan.push * this.strength;
  }

  /** Is there something big to the left of this spot that keeps the glass away? */
  covers(x: number, y: number): boolean {
    return this.terrain.blocks.some((block) => x > block.x && isBehind(block, x, y));
  }

  /** @param hail undefined means: no new lines */
  step(seconds: number, hail: Hail | undefined, walker: Walker): GlassNews {
    const change = seconds / GLASS.swellSeconds;
    const isHere = this.rhythm.stage === 'here';
    this.strength = Math.min(1, Math.max(0, this.strength + (isHere ? change : -change)));

    let flies = false;
    for (const line of this.lines) {
      flies ||= line.left > 0 && line.left <= seconds;
      line.left -= seconds;
    }
    const flying = this.lines.filter((line) => grainsOf(line).tail < line.to);
    if (flying.length < this.lines.length) this.lines.splice(0, this.lines.length, ...flying);

    this.untilNext -= seconds * (hail?.pace ?? 1);
    if (hail && this.untilNext <= 0) {
      const [shortest, longest] = GLASS.every;
      this.untilNext = shortest + (longest - shortest) * this.random();
      this.aimAt(walker, hail.isReal);
    }
    return { flies, hit: this.lines.find((line) => isHitBy(line, walker)) };
  }

  clear(): void {
    this.lines.length = 0;
    this.strength = 0;
    this.untilNext = GLASS.every[1];
  }

  /** The next line flies close to where somebody will be. */
  private aimAt({ x, y, vy }: Walker, isReal: boolean): void {
    const { sky, blocks } = this.terrain;
    const spread = (this.random() * 2 - 1) * GLASS.spread;
    const wanted = y - BODY.height / 2 + vy * GLASS.signSeconds * GLASS.leads + spread;
    const height = Math.min(sky?.bottom ?? Infinity, Math.max((sky?.top ?? 0) - BODY.height, wanted));
    const from = x - GLASS.view;
    const inTheWay = blocks.filter((it) => height > it.y && height < it.y + it.height && it.x + it.width > from);
    const to = Math.min(x + GLASS.view, ...inTheWay.map((it) => it.x));
    if (to > from) this.lines.push({ y: height, from, to, left: GLASS.signSeconds, isReal });
  }
}

/** Is a whole body behind this block? Whoever is much farther away stands in the wind again. */
function isBehind({ x, y, width, height }: Block, bodyX: number, bodyY: number): boolean {
  const isHidden = bodyY - BODY.height >= y + GLASS.thickness - 1 && bodyY <= y + height - GLASS.thickness + 1;
  return isHidden && bodyX - (x + width) < GLASS.lee;
}

function isHitBy(line: GlassLine, { x, y }: Walker): boolean {
  const { head, tail } = grainsOf(line);
  const isHere = x + BODY.halfWidth > Math.max(tail, line.from) && x - BODY.halfWidth < Math.min(head, line.to);
  return line.left < 0 && isHere && line.y > y - BODY.height - GLASS.thickness && line.y < y + GLASS.thickness;
}
