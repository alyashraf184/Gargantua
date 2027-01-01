import type { ItemLook } from '../../data/adventure';
import { ramp } from '../../logic/ease';
import type { ArtKit, Living, Moment } from '../kit';
import { BACKPACK } from './backpack';
import type { Figure } from './figure';
import { ITEMS } from './itemArt';

/** The parts begin to fly after this share of the work, and each of them takes this much of it. */
const STARTS = 0.06;
const TAKES = 0.34;
/** How high they fly above the straight way. */
const ARC = 44;
/** Where they go in, above the foot of the machine. */
const OPENING = 66;

/**
 * Whatever you have found for a machine: it flies out of the backpack, one part
 * after the other, and into the machine. All of it follows the ring that fills
 * up. So whoever lets go of the key gets everything back.
 */
export class CarriedParts implements Living {
  private readonly parts: readonly Figure[];

  constructor(
    private readonly kit: ArtKit,
    look: ItemLook,
    count: number,
    private readonly machine: { x: number; y: number },
    /** Is this machine being repaired right now? */
    private readonly isNow: () => boolean,
  ) {
    this.parts = Array.from({ length: count }, () => ITEMS[look].add(kit));
  }

  update({ hands, explorer: { x, y, facing = 1 } }: Moment): void {
    const { parts, machine } = this;
    const progress = hands?.does === 'repair' && this.isNow() ? hands.progress : 0;
    const from = { x: x - facing * BACKPACK.x, y: y - BACKPACK.y };
    const to = { x: machine.x, y: machine.y - OPENING };
    parts.forEach((part, i) => {
      const starts = STARTS + (i / parts.length) * (1 - STARTS - TAKES);
      const t = (progress - starts) / TAKES;
      if (t <= 0 || t >= 1) return part.hide();
      const way = ramp(t, 0, 1);
      const isStill = this.kit.isStill();
      const size = 0.9 * Math.min(1, t * 5, (1 - t) * 3 + 0.25);
      part.place({
        x: isStill ? to.x : from.x + (to.x - from.x) * way,
        y: isStill ? to.y - ARC : from.y + (to.y - from.y) * way - ARC * 4 * t * (1 - t),
        turn: isStill ? 0 : (1 - way) * 2.4 * facing,
        scaleX: size,
        scaleY: size,
        alpha: Math.min(1, t * 6, (1 - t) * 5),
      });
    });
  }
}
