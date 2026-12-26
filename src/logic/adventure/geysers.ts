import { GEYSER } from '../../config/adventureTuning';
import type { GeyserPlan } from '../../data/adventure';
import { throwUp } from '../walker';
import type { Part, Tick } from './events';

export type GeyserStage =
  | 'quiet'
  /** Something is going on down there. Step on it, or step back. */
  | 'bubbling'
  | 'spraying';

export interface Vent {
  readonly plan: GeyserPlan;
  stage: GeyserStage;
  /** Seconds since the stage began. */
  since: number;
  /** Seconds until the stage is over. */
  left: number;
}

/** Natural fountains. They hurt nobody, but they throw you high into the air. */
export class Geysers implements Part {
  readonly vents: readonly Vent[];

  constructor(plans: readonly GeyserPlan[]) {
    this.vents = plans.map((plan) => ({ plan, stage: 'quiet', since: 0, left: plan.first }));
  }

  step(tick: Tick): void {
    for (const vent of this.vents) {
      vent.since += tick.seconds;
      vent.left -= tick.seconds;
      if (vent.left <= 0) this.change(vent, tick);
      // In Reality View an imagined geyser throws nobody.
      if (vent.stage === 'spraying' && !tick.isHonest) this.lift(vent, tick);
    }
  }

  /** Geysers do not care who wakes up where. */
  reset(): void {}

  private change(vent: Vent, { tell }: Tick): void {
    const { x, every } = vent.plan;
    vent.since = 0;
    if (vent.stage === 'quiet') {
      vent.stage = 'bubbling';
      vent.left = GEYSER.bubbleSeconds;
      tell({ kind: 'geyser', what: 'bubbles', x });
    } else if (vent.stage === 'bubbling') {
      vent.stage = 'spraying';
      vent.left = GEYSER.spraySeconds;
      tell({ kind: 'geyser', what: 'sprays', x });
    } else {
      vent.stage = 'quiet';
      vent.left = every;
    }
  }

  /** It only throws somebody who is close to its mouth, so everybody flies equally high. */
  private lift({ plan: { x, height } }: Vent, { walker, body, terrain, tell }: Tick): void {
    const above = terrain.groundY(x) - walker.y;
    if (Math.abs(walker.x - x) > GEYSER.reach || above > GEYSER.mouth || above < -4) return;
    const speed = Math.sqrt(2 * body.gravity * (height - above));
    // It cannot push somebody who already flies this fast.
    if (walker.vy < -speed * 0.9) return;
    throwUp(walker, speed);
    tell({ kind: 'geyser', what: 'throws', x });
  }
}
