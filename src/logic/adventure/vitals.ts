import { ENERGY, HEARTS } from '../../config/adventureTuning';

/** The hearts and the energy of the explorer. */
export class Vitals {
  hearts: number;
  energy: number;
  /** Seconds left in which nothing can hurt. */
  private safeFor = 0;
  /** The same, but only after a hit. */
  private shakenFor = 0;
  /** Seconds until the energy starts to come back. */
  private breakFor = 0;
  /** How long the explorer has been resting. */
  private restedFor = 0;

  constructor(
    readonly mostHearts: number = HEARTS.atStart,
    readonly mostEnergy: number = ENERGY.full,
  ) {
    this.hearts = mostHearts;
    this.energy = mostEnergy;
  }

  get isDown(): boolean {
    return this.hearts === 0;
  }

  /** True right after a hit, and for a moment after a window was closed. */
  get isSafe(): boolean {
    return this.safeFor > 0;
  }

  /** True only after a hit. Whoever has just read something is safe too, but nothing has happened to them. */
  get isShaken(): boolean {
    return this.shakenFor > 0;
  }

  /** @returns true if it really cost a heart. */
  hurt(): boolean {
    if (this.isSafe || this.isDown) return false;
    this.hearts--;
    this.safeFor = HEARTS.safeSeconds;
    this.shakenFor = HEARTS.safeSeconds;
    return true;
  }

  /** Nothing can hurt for at least this long. */
  protect(seconds: number): void {
    this.safeFor = Math.max(this.safeFor, seconds);
  }

  /** For the end of a countdown: nothing helps any more. */
  loseAll(): void {
    this.hearts = 0;
  }

  /** Pay for something once. @returns false if there is not enough. */
  pay(cost: number): boolean {
    if (this.energy < cost) return false;
    this.energy -= cost;
    this.breakFor = ENERGY.breakSeconds;
    return true;
  }

  /** Pay for something that keeps running. @returns false once it is empty. */
  drain(perSecond: number, seconds: number): boolean {
    this.energy = Math.max(0, this.energy - perSecond * seconds);
    this.breakFor = ENERGY.breakSeconds;
    return this.energy > 0;
  }

  /** @param isAtRest true next to the ship or an awake stone. */
  step(seconds: number, isAtRest: boolean): void {
    this.safeFor = Math.max(0, this.safeFor - seconds);
    this.shakenFor = Math.max(0, this.shakenFor - seconds);
    this.breakFor = Math.max(0, this.breakFor - seconds);
    this.heal(seconds, isAtRest);
    if (!isAtRest && this.breakFor > 0) return;
    const speed = isAtRest ? ENERGY.perSecondAtRest : ENERGY.perSecond;
    this.energy = Math.min(this.mostEnergy, this.energy + speed * seconds);
  }

  private heal(seconds: number, isAtRest: boolean): void {
    this.restedFor = isAtRest && this.hearts < this.mostHearts ? this.restedFor + seconds : 0;
    if (this.restedFor < HEARTS.healSeconds) return;
    this.restedFor = 0;
    this.hearts++;
  }

  /** One heart and all energy, at once. For a singing stone on the way. */
  mend(): void {
    this.hearts = Math.min(this.mostHearts, this.hearts + 1);
    this.energy = this.mostEnergy;
  }

  /** All hearts and all energy, as if the day had just begun. */
  refill(): void {
    this.hearts = this.mostHearts;
    this.energy = this.mostEnergy;
    this.safeFor = 0;
    this.shakenFor = 0;
    this.breakFor = 0;
  }
}
