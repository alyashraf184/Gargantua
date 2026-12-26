import { BODY, ENERGY } from '../src/config/adventureTuning';
import type { AdventureRun } from '../src/logic/adventure/adventureRun';
import type { Guardian } from '../src/logic/adventure/guardian';
import type { Walker } from '../src/logic/walker';
import { keysToward } from './explorer';
import type { FightKeys } from './heroFight';
import type { SkyEyes } from './skyEyes';

/** Close enough to a dizzy guardian to send a pulse. */
const PULSE_FROM = 150;

/**
 * How the robot player stands up to a guardian that flies: it waits in the middle
 * of the open sky, gets out of every line in time, and comes close when the big
 * one is dizzy.
 */
export class SkyFight {
  constructor(
    private readonly walker: Walker,
    private readonly run: AdventureRun,
    private readonly guardian: Guardian,
    /** Undefined: it does not look out for anything and hopes for the best. */
    private readonly eyes: SkyEyes | undefined,
    private readonly reaction: number,
  ) {}

  next(): FightKeys {
    const { walker, guardian, eyes } = this;
    const { plan, mood, since } = guardian;
    const isReady = mood === 'dizzy' && since > this.reaction;
    const goal = isReady || !eyes ? guardian : { x: plan.home, y: plan.floats ?? guardian.y };
    const { direction, swims = 0 } = keysToward(walker, goal.x, goal.y + BODY.height / 2);
    const isClose = Math.hypot(guardian.x - walker.x, guardian.y - walker.y + BODY.height / 2) < PULSE_FROM;
    return {
      direction,
      jump: false,
      swims: eyes?.wayOut || swims,
      pulse: isReady && isClose && this.run.vitals.energy >= ENERGY.pulse,
    };
  }
}
