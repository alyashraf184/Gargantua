/**
 * Runs game logic in small, equal ticks, no matter how fast the screen updates.
 *
 * Without this, a jump on a fast 144 Hz screen would not be exactly the same as
 * a jump on a slow laptop.
 */
export class FixedClock {
  private leftover = 0;
  readonly tick: number;

  constructor(ticksPerSecond: number) {
    this.tick = 1 / ticksPerSecond;
  }

  /** Add the time since the last frame. Returns how many ticks to run now. */
  advance(seconds: number): number {
    // After a long pause (a hidden tab), do not try to catch up all at once.
    this.leftover += Math.min(seconds, 0.1);
    const ticks = Math.floor(this.leftover / this.tick);
    this.leftover -= ticks * this.tick;
    return ticks;
  }

  /** How far we are between the last tick and the next one, from 0 to 1. */
  get blend(): number {
    return this.leftover / this.tick;
  }
}
