import { BODY, ROOF_HEIGHT, SKYFALL } from '../../config/adventureTuning';
import { COMFORT } from '../../config/tuning';
import type { Updraft } from '../../data/adventure';
import type { Layout, Stretch } from '../../data/types';
import { isOverLedge, ledgeY, type Terrain } from '../terrain';
import { isInside, isUnderRoof, wayInto } from './shadows';

/** A bomb that lands right next to a roof still hits whoever is this close to its end. */
const EDGE = SKYFALL.reach + BODY.halfWidth;

const inner = ({ from, to }: Stretch): Stretch => ({ from: from + EDGE, to: to - EDGE });

/**
 * Knows where nothing that falls from the sky can hit you: next to the ship, below
 * a roof or a ledge, and in the hot air of a chimney, which blows stones away.
 */
export class Cover {
  /** Lava bombs only fall here. */
  readonly openSky: readonly Stretch[];
  private readonly ship: Stretch;
  private readonly roofs: readonly Stretch[];
  private readonly chimneys: readonly Stretch[];
  /** All places on the ground where somebody can hide while nothing blows. */
  private readonly places: readonly Stretch[];

  /** @param roofs stretches below a roof of stone */
  constructor(
    private readonly terrain: Terrain,
    { shipX, ledges }: Layout,
    roofs: readonly Stretch[],
    updrafts: readonly Updraft[],
  ) {
    this.ship = { from: shipX - COMFORT.shipSafeRadius, to: shipX + COMFORT.shipSafeRadius };
    this.chimneys = updrafts.filter((it) => it.isHot).map(({ x, width }) => ({ from: x - width / 2, to: x + width / 2 }));
    this.roofs = roofs.map(inner);
    const closed = [this.ship, ...this.chimneys].map(({ from, to }) => ({ from: from - EDGE, to: to + EDGE }));
    this.openSky = gapsBetween(closed, terrain.width);
    const shelves = ledges
      .map(({ x, width }) => inner({ from: x, to: x + width }))
      .filter(({ from, to }) => from < to && this.isBelowLedge((from + to) / 2, terrain.groundY((from + to) / 2)));
    this.places = [this.ship, ...this.roofs, ...shelves];
  }

  /** @param isBlowing true while hot air comes out of the chimneys */
  covers(x: number, y: number, isBlowing: boolean): boolean {
    if (isInside([this.ship], x) || (isBlowing && isInside(this.chimneys, x))) return true;
    return isUnderRoof(this.roofs, this.terrain, x, y) || this.isBelowLedge(x, y);
  }

  /** The way to the closest cover on the ground. Below zero is to the left. */
  wayFrom(x: number, isBlowing: boolean): number {
    return wayInto(isBlowing ? [...this.places, ...this.chimneys] : this.places, x);
  }

  private isBelowLedge(x: number, y: number): boolean {
    const { ledges, goneLedges } = this.terrain;
    return ledges.some((ledge, index) => {
      const above = y - ledgeY(ledge, x);
      return !goneLedges.has(index) && isOverLedge(ledge, x, -EDGE) && above > BODY.height && above < ROOF_HEIGHT * 3;
    });
  }
}

/** What is left between these stretches. */
function gapsBetween(stretches: readonly Stretch[], width: number): Stretch[] {
  const gaps: Stretch[] = [];
  let from = 0;
  for (const it of [...stretches].sort((a, b) => a.from - b.from)) {
    if (it.from > from) gaps.push({ from, to: it.from });
    from = Math.max(from, it.to);
  }
  if (from < width) gaps.push({ from, to: width });
  return gaps;
}
