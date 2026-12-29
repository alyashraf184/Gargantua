import { COMFORT } from '../config/tuning';
import type { Hazard } from '../data/types';
import { stepComfort, type Place } from '../logic/comfort';

/** How comfortable the explorer is right now. */
export class Suit {
  /** 1 is cozy. At 0 it is time to go back to the ship. */
  level = 1;
  place: Place = 'safe';
  private hasWarned = false;

  /**
   * @param warn called once each time the level gets low.
   * @param protection how many times longer the suit lasts than without any upgrade
   */
  constructor(
    private readonly hazard: Hazard,
    private readonly warn: () => void,
    private readonly protection = 1,
  ) {}

  /** @returns true once the suit has had enough. */
  update(seconds: number, place: Place): boolean {
    this.place = place;
    this.level = stepComfort(this.level, place, this.hazard, seconds, this.protection);

    const isLow = this.level < COMFORT.warnBelow;
    if (isLow && !this.hasWarned && this.place !== 'safe') {
      this.hasWarned = true;
      this.warn();
    }
    if (!isLow) this.hasWarned = false;
    return this.level === 0;
  }

  refill(): void {
    this.level = 1;
    this.place = 'safe';
    this.hasWarned = false;
  }
}
