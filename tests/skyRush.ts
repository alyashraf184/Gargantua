import { FLY } from '../src/config/tuning';
import type { AdventureRun } from '../src/logic/adventure/adventureRun';
import { stepWalker, type Walker, type WalkerBody } from '../src/logic/walker';
import { inputFor, type MoveKeys } from './explorer';
import { TICK } from './helpers';
import type { Direction } from './heroBrain';
import type { Router } from './route';
import type { SkyEyes } from './skyEyes';

/** It thinks about what happens in the next moments, for this many ticks. */
const LOOKS_AHEAD = Math.round(0.7 / TICK);
/** Nobody changes their mind more often than this. In seconds. */
const KEEPS_KEYS = 0.12;
/** Getting hit is as bad as losing this many seconds. */
const HIT_COST = 4;
/** So is every moment down in the heat, but much less. */
const HEAT_COST = 0.6;

const KEYS: readonly { direction: Direction; swims: Direction }[] = ([1, 0, -1] as const).flatMap((direction) =>
  ([0, -1, 1] as const).map((swims) => ({ direction, swims })),
);

/**
 * How the robot player flies away from something big. Nobody stops in the middle of
 * an escape, so it never plans from place to place. It holds the keys that bring it
 * farthest, and changes them when something comes its way.
 */
export class SkyRush {
  private keys: MoveKeys = { direction: 1, swims: 0, jump: false };
  private keepsFor = 0;

  constructor(
    private readonly walker: Walker,
    private readonly body: WalkerBody,
    private readonly run: AdventureRun,
    private readonly eyes: SkyEyes,
  ) {}

  /** @param costs how far it still is from every spot of the map */
  next(router: Router, costs: ReadonlyMap<string, number>): MoveKeys {
    this.keepsFor -= TICK;
    if (this.keepsFor > 0) return { ...this.keys, jump: false };
    this.keepsFor = KEEPS_KEYS;
    let fewest = Infinity;
    for (const { direction, swims } of KEYS) {
      // From a deck, everything begins with a jump.
      const keys: MoveKeys = { direction, swims, jump: swims === -1 && this.walker.standingOn !== null };
      const cost = this.imagine(keys, router, costs);
      if (cost < fewest) [this.keys, fewest] = [keys, cost];
    }
    return this.keys;
  }

  /** Where would these keys lead, and what would happen on the way? */
  private imagine(keys: MoveKeys, router: Router, costs: ReadonlyMap<string, number>): number {
    const { terrain } = router.land;
    const walker = { ...this.walker };
    let isHit = false;
    for (let tick = 0; tick < LOOKS_AHEAD; tick++) {
      const push = this.run.glass?.pushAt(walker.x, walker.y) ?? 0;
      const input = inputFor({ ...keys, jump: keys.jump && tick === 0 });
      stepWalker(walker, { ...input, push, lift: 0 }, this.body, terrain, TICK);
      isHit ||= this.eyes.seesHit(walker, tick * TICK);
    }
    const heat = Math.max(0, walker.y - (terrain.sky?.hot ?? Infinity)) / FLY.up;
    return router.costFrom(walker, costs) + (isHit ? HIT_COST : 0) + heat * HEAT_COST;
  }
}
