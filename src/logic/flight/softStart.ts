import { SOFT_START } from '../../config/flightTuning';

/** Lets the time of a flight run slowly at first after a break, and then faster and faster. */
export class SoftStart {
  /** Seconds of the flight since the last break. */
  private age = Infinity;

  /** The break is over. */
  begin(): void {
    this.age = 0;
  }

  /** @returns how much of this time counts for the flight */
  step(seconds: number): number {
    const share = Math.min(1, this.age / SOFT_START.seconds);
    const passed = seconds * (SOFT_START.slowest + (1 - SOFT_START.slowest) * share);
    this.age += passed;
    return passed;
  }
}
