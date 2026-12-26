import { MISSION } from '../../config/adventureTuning';
import type { ChasePlan, Mission, MissionStep, SailPlan, Spot } from '../../data/adventure';
import type { Terrain } from '../terrain';

export type MissionNews =
  | { kind: 'item'; index: number; found: number; total: number }
  /** A step is done. `next` is undefined after the last one. */
  | { kind: 'step'; next: MissionStep | undefined }
  /** The countdown has ended. */
  | { kind: 'late' };

/** Height of a spot. Without y, it lies on the ground. */
export const heightOf = ({ x, y }: Spot, terrain: Terrain): number => y ?? terrain.groundY(x);

/** Keeps track of how far a mission has come. */
export class MissionRun {
  /** Things of the current step that are already picked up, by number. */
  readonly collected: Set<number>;
  /** Seconds left in the current step, if it has a countdown. */
  left: number | undefined;

  /**
   * @param done how many steps were finished on an earlier visit
   * @param items what was already picked up for the next step
   */
  constructor(
    readonly mission: Mission,
    private readonly terrain: Terrain,
    public done = 0,
    items: Iterable<number> = [],
  ) {
    this.collected = new Set(items);
    this.startClock();
  }

  /** The step to do now, or undefined once everything is done. */
  get step(): MissionStep | undefined {
    return this.mission.steps[this.done];
  }

  get isDone(): boolean {
    return this.step === undefined;
  }

  /** True while the explorer has to run away from something. */
  get isEscaping(): boolean {
    const { step } = this;
    return step?.do === 'reach' && [step.within, step.flood, step.chase, step.sail].some((it) => it !== undefined);
  }

  /** The storm that blows in this step without a break, or 0. */
  get gale(): number {
    const { step } = this;
    return step?.do === 'reach' ? (step.gale ?? 0) : 0;
  }

  /** What comes after you in this step, if anything does. */
  get chase(): ChasePlan | undefined {
    const { step } = this;
    return step?.do === 'reach' ? step.chase : undefined;
  }

  /** The sail that gives you shade in this step, if there is one. */
  get sail(): SailPlan | undefined {
    const { step } = this;
    return step?.do === 'reach' ? step.sail : undefined;
  }

  /** True once the guardian is a friend. */
  get isCalmed(): boolean {
    return this.mission.steps.slice(0, this.done).some((step) => step.do === 'calm');
  }

  /**
   * Where an escape begins: at the machine that was used right before it.
   * Undefined while nobody has to run.
   */
  get escapeStart(): number | undefined {
    if (this.step?.do !== 'reach') return undefined;
    const before = this.mission.steps[this.done - 1];
    return before?.do === 'use' ? before.at.x : undefined;
  }

  /** The machine that can be used now, if somebody stands next to it. */
  machineAt(x: number, y: number): (MissionStep & { do: 'use' }) | undefined {
    const { step } = this;
    if (step?.do !== 'use') return undefined;
    const isNear = Math.abs(step.at.x - x) <= MISSION.useReach;
    const isSameHeight = Math.abs(heightOf(step.at, this.terrain) - y) < MISSION.useReach * 2;
    return isNear && isSameHeight ? step : undefined;
  }

  /** The machine has been used for long enough. */
  use(): MissionNews | undefined {
    return this.step?.do === 'use' ? this.finishStep() : undefined;
  }

  /** The guardian is calm now. */
  calm(): MissionNews | undefined {
    return this.step?.do === 'calm' ? this.finishStep() : undefined;
  }

  update(seconds: number, x: number, y: number): MissionNews | undefined {
    const { step } = this;
    if (step?.do === 'collect') return this.collect(step.spots, x, y);
    if (step?.do !== 'reach') return undefined;
    const isSameHeight = step.y === undefined || Math.abs(step.y - y) < MISSION.itemReach;
    if (Math.abs(step.x - x) <= MISSION.arriveReach && isSameHeight) return this.finishStep();
    if (this.left === undefined) return undefined;
    this.left = Math.max(0, this.left - seconds);
    return this.left === 0 ? { kind: 'late' } : undefined;
  }

  /** After losing all hearts, a countdown starts again. Everything else is kept. */
  restart(): void {
    this.startClock();
  }

  /** Where to go now: the closest spot of this step. */
  goalFrom(x: number, y?: number): number | undefined {
    return this.goalSpotFrom(x, y)?.x;
  }

  /** The same, with its height. */
  goalSpotFrom(x: number, y?: number): { x: number; y: number } | undefined {
    const { step } = this;
    if (!step || step.do === 'calm') return undefined;
    const place = (spot: Spot): { x: number; y: number } => ({ x: spot.x, y: heightOf(spot, this.terrain) });
    if (step.do === 'use') return place(step.at);
    if (step.do === 'reach') return place(step);
    const wayTo = (spot: { x: number; y: number }): number => Math.hypot(spot.x - x, y === undefined ? 0 : spot.y - y);
    const left = step.spots.filter((_, index) => !this.collected.has(index)).map(place);
    return left.sort((a, b) => wayTo(a) - wayTo(b))[0];
  }

  private collect(spots: readonly Spot[], x: number, y: number): MissionNews | undefined {
    const index = spots.findIndex((spot, i) => {
      if (this.collected.has(i)) return false;
      const dx = Math.abs(spot.x - x);
      const dy = Math.abs(heightOf(spot, this.terrain) - y);
      return dx < MISSION.itemReach && dy < MISSION.itemReach * 1.4;
    });
    if (index === -1) return undefined;
    this.collected.add(index);
    if (this.collected.size === spots.length) return this.finishStep();
    return { kind: 'item', index, found: this.collected.size, total: spots.length };
  }

  private finishStep(): MissionNews {
    this.done++;
    this.collected.clear();
    this.startClock();
    return { kind: 'step', next: this.step };
  }

  private startClock(): void {
    const { step } = this;
    this.left = step?.do === 'reach' ? step.within : undefined;
  }
}
