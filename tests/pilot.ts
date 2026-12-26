import { FLIGHT } from '../src/config/flightTuning';
import type { FlightPlan } from '../src/data/flight';
import { courseOf } from '../src/flight/courseOf';
import type { Gear } from '../src/logic/adventure/gear';
import { FlightRun, type FlightEvent } from '../src/logic/flight/flightRun';
import { PilotBrain, type PilotRules } from './pilotBrain';

export const FLIGHT_TICK = 1 / FLIGHT.ticksPerSecond;
/** Longer than any flight, even with a few crashes. In seconds. */
const TOO_LONG = 400;

export interface PilotOptions extends PilotRules {
  gear?: Gear;
  shardsTaken?: readonly number[];
}

/** Flies a whole level with the same rules as the real game, but without any pictures. */
export class Pilot {
  readonly run: FlightRun;
  readonly events: FlightEvent[] = [];
  seconds = 0;
  downs = 0;
  private readonly brain: PilotBrain;

  constructor(plan: FlightPlan, { gear, shardsTaken, ...rules }: PilotOptions = {}) {
    this.run = new FlightRun(courseOf(plan), { gear, shardsTaken });
    this.brain = new PilotBrain(this.run, rules);
  }

  /** From the start to the planet, with as many tries as it needs. */
  fly(): this {
    const { run } = this;
    let wasHonest = false;
    while (!run.hasArrived) {
      if (this.seconds > TOO_LONG) throw new Error(`The pilot got lost at ${Math.round(run.distance)}.`);
      const keys = this.brain.think(FLIGHT_TICK);
      if (wasHonest && !keys.isHonest) run.leaveReality();
      wasHonest = keys.isHonest;
      run.tick(keys, FLIGHT_TICK);
      this.seconds += FLIGHT_TICK;
      this.events.push(...run.takeEvents());
      if (!run.vitals.isDown) continue;
      this.downs++;
      run.restart();
    }
    return this;
  }

  /** Everything that hit the ship, such as "rock". */
  get hits(): string[] {
    return this.events.flatMap((it) => (it.kind === 'hurt' || it.kind === 'down' ? [it.by] : []));
  }
}
