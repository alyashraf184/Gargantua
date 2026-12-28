import { THOUGHTS } from '../config/tuning';
import type { Thought } from '../data/types';

/** Lets the explorer think something at a special place, once per visit. */
export class ThoughtFinder {
  private readonly left: Set<Thought>;
  private pause: number = THOUGHTS.firstAfterSeconds;

  constructor(thoughts: readonly Thought[]) {
    this.left = new Set(thoughts);
  }

  /** @returns a thought that belongs right here, if there is one and it is quiet. */
  update(seconds: number, x: number, y: number): Thought | undefined {
    this.pause -= seconds;
    if (this.pause > 0) return undefined;
    for (const thought of this.left) {
      if (x < thought.from || x > thought.to) continue;
      if (y > (thought.above ?? Infinity) || y < (thought.below ?? -Infinity)) continue;
      this.left.delete(thought);
      this.pause = THOUGHTS.pauseSeconds;
      return thought;
    }
    return undefined;
  }
}
