import { COMFORT } from '../config/tuning';
import type { Planet } from '../data/types';
import { placeAt, stepComfort, type Place } from '../logic/comfort';

/** How comfortable the explorer is right now. */
export class Suit {
  /** 1 is cozy. At 0 it is time to go back to the ship. */
  level = 1;
  place: Place = 'safe';
  private hasWarned = false;

  /** @param warn called once each time the level gets low. */
  constructor(
    private readonly planet: Planet,
    private readonly warn: () => void,
  ) {}

  /** @returns true once the suit has had enough. */
  update(seconds: number, x: number, y: number): boolean {
    const { layout, hazard } = this.planet;
    this.place = placeAt(layout, x, y);
    this.level = stepComfort(this.level, this.place, hazard, seconds);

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
