import { FLARE, ROOF_HEIGHT } from '../../config/adventureTuning';
import { COMFORT } from '../../config/tuning';
import type { FlarePlan } from '../../data/adventure';
import type { Layout, Stretch } from '../../data/types';
import { ledgeY, type Terrain } from '../terrain';

/** How finely we follow the light, in pixels. */
const STEP = 8;

/** Knows where the light of the star cannot reach you. */
export class Shadows {
  /** All stretches of ground where somebody can hide, from left to right. */
  readonly places: readonly Stretch[];
  private readonly highest: number;

  /** @param roofs stretches below a roof of stone */
  constructor(
    private readonly terrain: Terrain,
    private readonly layout: Layout,
    private readonly plan: FlarePlan,
    private readonly roofs: readonly Stretch[],
  ) {
    this.highest = Math.min(
      ...layout.corners.map(([, y]) => y),
      ...layout.ledges.map((ledge) => ledge.y - Math.abs(ledge.rise ?? 0)),
    );
    this.places = this.findPlaces();
  }

  /** Is somebody with their feet at this spot in the shadow? */
  covers(x: number, y: number): boolean {
    if (Math.abs(x - this.layout.shipX) <= COMFORT.shipSafeRadius) return true;
    if (isUnderRoof(this.roofs, this.terrain, x, y)) return true;
    return this.isBehindSomething(x, y - FLARE.coveredHeight);
  }

  /** Walks from a spot toward the star, along the light, until something is in the way. */
  private isBehindSomething(x: number, y: number): boolean {
    const { terrain, plan } = this;
    const step = plan.from === 'left' ? -STEP : STEP;
    let light = y;
    for (let at = x; at > 0 && at < terrain.width && light > this.highest; at += step) {
      if (terrain.groundY(at) < light || this.isInLedge(at, light)) return true;
      light -= plan.slope * STEP;
    }
    return false;
  }

  private isInLedge(x: number, y: number): boolean {
    return this.layout.ledges.some((ledge) => {
      if (x < ledge.x || x > ledge.x + ledge.width) return false;
      const top = ledgeY(ledge, x);
      return y > top && y < top + FLARE.ledgeThickness;
    });
  }

  private findPlaces(): Stretch[] {
    const places: Stretch[] = [];
    let start: number | undefined;
    for (let x = 0; x <= this.terrain.width; x += STEP) {
      const isDark = this.covers(x, this.terrain.groundY(x));
      if (isDark) start ??= x;
      const isOver = !isDark || x + STEP > this.terrain.width;
      if (!isOver || start === undefined) continue;
      const end = isDark ? x : x - STEP;
      if (end - start >= FLARE.narrowestShadow) places.push({ from: start, to: end });
      start = undefined;
    }
    return places;
  }
}

export function isInside(stretches: readonly Stretch[], x: number): boolean {
  return stretches.some(({ from, to }) => x >= from && x <= to);
}

/** The way into the closest of these stretches. Below zero is to the left, 0 means: right here. */
export function wayInto(stretches: readonly Stretch[], x: number): number {
  let best = Infinity;
  for (const { from, to } of stretches) {
    const way = x < from ? from - x : x > to ? to - x : 0;
    if (Math.abs(way) < Math.abs(best)) best = way;
  }
  return best;
}

/** Is somebody with their feet at this spot below one of these roofs? */
export function isUnderRoof(roofs: readonly Stretch[], terrain: Terrain, x: number, y: number): boolean {
  return isInside(roofs, x) && y > terrain.groundY(x) - ROOF_HEIGHT;
}
