import type { Toys } from '../../logic/adventure/toys';
import { ramp } from '../../logic/ease';
import { DEPTH, type ArtKit, type Living, type Moment } from '../kit';
import { Figure } from './figure';
import type { CreatureLook } from './looks';
import { paintSeed } from './wishlingArt';

const SIZE = { width: 66, height: 90 };
/** The explorer holds the foot of the seed above the helmet. */
const HAND = 53;

/** The seed that carries the explorer. It is as big as an umbrella. */
export class SeedRideArt implements Living {
  private readonly seed: Figure;
  private shown = 0;
  /** Where it was let go. From there, it flies on alone. */
  private at = { x: 0, y: 0 };
  private tilt = 0;

  constructor(
    private readonly kit: ArtKit,
    private readonly toys: Toys,
    look: CreatureLook,
  ) {
    const umbrella = new Path2D('M33 81V27M33 27Q8 26 6 12M33 27Q17 18 17 5M33 27V2M33 27Q49 18 49 5M33 27Q58 26 60 12');
    this.seed = new Figure(kit, {
      ...SIZE,
      pivot: { x: 33, y: 84 },
      depth: DEPTH.explorer - 1,
      outline: umbrella,
      isHollow: true,
      isSelfLit: true,
      draw: (pen) => {
        pen.scale(3, 3);
        paintSeed(pen, look);
      },
    });
  }

  update({ seconds, time, explorer }: Moment): void {
    const { toys } = this;
    const isStill = this.kit.isStill();
    if (toys.isFloating) {
      this.shown = Math.min(1, this.shown + seconds * 6);
      this.at = { x: explorer.x, y: explorer.y - HAND };
      // It leans into the wind, and hangs back a little.
      const wanted = (explorer.vx ?? 0) * 0.0016;
      this.tilt += (wanted - this.tilt) * (1 - Math.exp(-5 * seconds));
    } else {
      this.shown = Math.max(0, this.shown - seconds * 0.9);
      this.at.y -= 74 * seconds;
      this.at.x += Math.sin(time * 2.1) * 26 * seconds;
    }
    if (this.shown === 0) return this.seed.hide();
    // Right before it gets tired, it trembles.
    const isTired = toys.isFloating && toys.seedLeft < 0.22 && !isStill;
    const tremble = isTired ? Math.sin(time * 34) * 0.05 : 0;
    const swing = isStill ? 0 : Math.sin(time * 2.4) * 0.06;
    const size = 0.4 + 0.6 * ramp(this.shown, 0, 1);
    this.seed.place({ ...this.at, turn: this.tilt + swing + tremble, scaleX: size, scaleY: size, alpha: this.shown });
  }
}
