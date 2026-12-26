import { LAVA } from '../../config/adventureTuning';
import type { Pool } from '../../data/types';
import { throwUp, type Walker } from '../walker';
import type { Part, Tick } from './events';
import type { MissionRun } from './missionRun';

/**
 * Lava hurts, but it never swallows anybody: it throws you up, so there is always
 * a way out. Besides the pools, there may be a flood that rises during an escape
 * and sinks again once you have made it.
 */
export class Lava implements Part {
  /** Height of the flood. Undefined while there is none. */
  level: number | undefined;

  constructor(
    private readonly pools: readonly Pool[],
    private readonly mission: MissionRun,
  ) {}

  step({ seconds, walker, isHonest, hurt }: Tick): void {
    this.moveFlood(seconds);
    if (isHonest || !this.reaches(walker)) return;
    throwUp(walker, LAVA.throwSpeed);
    hurt('lava');
  }

  reset(): void {
    this.level = undefined;
  }

  private reaches({ x, y }: Walker): boolean {
    if (this.level !== undefined && y > this.level + LAVA.wading) return true;
    return this.pools.some(({ from, to, y: top }) => x >= from && x <= to && y > top + LAVA.wading);
  }

  private moveFlood(seconds: number): void {
    const { step } = this.mission;
    const plan = step?.do === 'reach' ? step.flood : undefined;
    if (plan) {
      const speed = (plan.from - plan.to) / plan.seconds;
      this.level = Math.max(plan.to, (this.level ?? plan.from) - speed * seconds);
    } else if (this.level !== undefined) {
      this.level += LAVA.sinkSpeed * seconds;
      if (this.level > LAVA.deepest) this.level = undefined;
    }
  }
}
