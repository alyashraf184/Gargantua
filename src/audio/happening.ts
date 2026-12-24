import { between } from './noteMath';

/** Something that happens again and again, but never at regular times. */
export interface Happening {
  /** The shortest and the longest wait until the next time, in seconds. */
  every: readonly [number, number];
  /** Seconds until the first time. Leave out for a random wait. */
  first?: number;
  /** Make the sound. `at` is when it should start, on the audio clock. */
  play(at: number): void;
}

/** Sounds are planned this many seconds early, so a busy moment cannot delay them. */
const PLAN_AHEAD = 0.4;

/** Waits for the right moment, lets the thing happen, and picks the next moment. */
export class HappeningTimer {
  private next: number;

  constructor(
    private readonly happening: Happening,
    now: number,
  ) {
    this.next = now + (happening.first ?? between(0, happening.every[1]));
  }

  /** `now` is the audio clock. It stands still while the sound sleeps, and so do we. */
  tick(now: number): void {
    while (this.next < now + PLAN_AHEAD) {
      this.happening.play(this.next);
      this.next = Math.max(this.next, now) + between(...this.happening.every);
    }
  }
}
