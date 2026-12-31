import { SCAN } from '../src/config/tuning';
import type { Adventure } from '../src/data/adventure';
import type { Planet } from '../src/data/types';
import { AdventureRun, buildTerrain } from '../src/logic/adventure/adventureRun';
import type { AdventureEvent } from '../src/logic/adventure/events';
import { enduranceIn, type Gear } from '../src/logic/adventure/gear';
import { stepComfort } from '../src/logic/comfort';
import { HoldToAct } from '../src/logic/holdToAct';
import type { Terrain } from '../src/logic/terrain';
import { createWalker, type Walker, type WalkerBody } from '../src/logic/walker';
import { HeroBrain, type HeroKeys, type HeroRules, type Play } from './heroBrain';
import { bodyFor, TICK } from './helpers';

/** No mission takes this many seconds. */
const FOREVER = 1800;

export interface HeroOptions extends HeroRules {
  gear?: Gear;
}

/**
 * Plays a whole adventure with the same rules as the real game, but without any
 * pictures. A mission of two minutes is over in less than a second.
 */
export class Hero {
  readonly run: AdventureRun;
  readonly walker: Walker;
  readonly brain: HeroBrain;
  readonly events: AdventureEvent[] = [];
  /** Seconds since the start. */
  seconds = 0;
  downs = 0;
  private readonly terrain: Terrain;
  private readonly body: WalkerBody;
  private readonly hold = new HoldToAct<string>(SCAN.emptySeconds);
  private comfort = 1;

  constructor(
    private readonly planet: Planet,
    adventure: Adventure,
    random: () => number,
    { gear, ...rules }: HeroOptions = {},
  ) {
    this.terrain = buildTerrain(planet.layout, adventure);
    this.body = bodyFor(planet);
    this.walker = createWalker(this.terrain, planet.layout.shipX);
    this.run = new AdventureRun(adventure, planet.layout, this.terrain, { random, gear });
    this.brain = new HeroBrain(planet, adventure, this.walker, this.run, rules);
  }

  /** Plays the mission from the first step to the last. */
  finishMission(): void {
    this.play(this.brain.finishMission());
  }

  play(plan: Play): void {
    for (let next = plan.next(TICK); !next.done; next = plan.next(TICK)) {
      this.tick(next.value);
      if (this.seconds > FOREVER) throw new Error('The hero needs forever.');
    }
  }

  private tick({ direction, jump, holdsScan, isHonest, pulse, swims }: HeroKeys): void {
    const { run, walker } = this;
    run.comfort = this.comfort;
    const { hazard } = this.planet;
    // On land it always jumps as high as it can. Under water, the same key swims up.
    const holdsJump = !this.terrain.carries(walker) || swims === -1;
    run.tick(walker, { direction, jump, holdsJump, dives: swims === 1, isHonest, pulse }, this.body, TICK);
    const place = run.placeAt(walker.x, walker.y);
    this.comfort = stepComfort(this.comfort, place, hazard, TICK, enduranceIn(run.adventure, hazard.kind, run.gear));
    this.seconds += TICK;

    const machine = run.mission.machineAt(walker.x, walker.y);
    const goal = machine && 'machine';
    if (this.hold.update(TICK, goal, machine?.seconds ?? 1, holdsScan)) run.useMachine(machine?.item);
    for (const event of run.takeEvents()) {
      this.events.push(event);
      // A hit empties the ring, like in the game.
      if (event.kind === 'hurt') this.hold.interrupt();
      if (event.kind === 'down') this.wakeUp();
    }
  }

  private wakeUp(): void {
    this.downs++;
    this.comfort = 1;
    this.hold.interrupt();
    Object.assign(this.walker, createWalker(this.terrain, this.run.restartX));
    this.run.restart();
  }
}

export const countHits = (events: readonly AdventureEvent[]): number =>
  events.filter(({ kind }) => kind === 'hurt' || kind === 'down').length;
