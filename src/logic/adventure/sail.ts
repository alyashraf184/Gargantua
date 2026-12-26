import { SAIL } from '../../config/adventureTuning';
import type { Stretch } from '../../data/types';
import type { Part, Tick } from './events';
import type { MissionRun } from './missionRun';

/**
 * The shadow of a huge sail in the sky. It travels to the goal of an escape, and
 * whoever wants to get there walks inside it. It waits for the slow ones, but it
 * never comes back.
 */
export class Sail implements Part {
  /** The middle of its shadow. Undefined while there is no sail in the sky. */
  x: number | undefined;
  private since = 0;

  constructor(private readonly mission: MissionRun) {}

  get shade(): Stretch | undefined {
    const { x } = this;
    const { sail } = this.mission;
    if (x === undefined || !sail) return undefined;
    return { from: x - sail.width / 2, to: x + sail.width / 2 };
  }

  step({ seconds, walker }: Tick): void {
    const { sail, escapeStart, step } = this.mission;
    if (!sail || escapeStart === undefined || step?.do !== 'reach') {
      this.reset();
      return;
    }
    this.since += seconds;
    this.x ??= escapeStart;
    if (this.since < SAIL.startSeconds) return;
    const half = sail.width / 2;
    const lead = this.x - walker.x;
    // The shadow must not get out of reach.
    if (lead > half + SAIL.waitsAt) return;
    const pace = 1 - (lead / half) * SAIL.eagerness;
    this.x = Math.min(step.x, this.x + sail.speed * Math.min(1 + SAIL.eagerness, pace) * seconds);
  }

  /** After waking up, it starts again from the beginning. */
  reset(): void {
    this.x = undefined;
    this.since = 0;
  }
}
