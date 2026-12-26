import { CHASE } from '../../config/adventureTuning';
import type { Part, Tick } from './events';
import type { MissionRun } from './missionRun';

/**
 * A wall of frost or ash that comes from the left, right behind somebody who
 * runs away. It is a fair hunter: it waits a little for the slow ones and hurries
 * after the quick ones, so it always feels close.
 */
export class Chase implements Part {
  /** Its front. Everything to the left of it is lost. Undefined while nothing comes. */
  front: number | undefined;

  constructor(private readonly mission: MissionRun) {}

  step({ seconds, walker, terrain, isHonest, hurt }: Tick): void {
    const { chase, escapeStart } = this.mission;
    if (!chase || escapeStart === undefined) {
      this.front = undefined;
      return;
    }
    this.front ??= escapeStart - chase.head;
    const pace = (walker.x - this.front) / CHASE.distance;
    this.front += chase.speed * Math.min(CHASE.fastest, Math.max(CHASE.slowest, pace)) * seconds;
    if (walker.x >= this.front) return;
    // The frost is imagined, and it grows below the ice. The ash and the storm could be real.
    const isFrost = chase.with === 'frost';
    if (isFrost && (isHonest || !terrain.isDeep(walker.y))) return;
    // It comes from behind, so it always throws you forward.
    hurt(chase.with, walker.x - 1);
  }

  /** After waking up, it starts again from the beginning. */
  reset(): void {
    this.front = undefined;
  }
}
