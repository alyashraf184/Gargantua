import { WIDE_VIEW } from '../config/tuning';
import { SoftSpring } from './softSpring';

/** What happens around the explorer right now. */
export interface Surroundings {
  /** Something is after the player. */
  isInDanger: boolean;
  /** Both feet are on the ground. */
  isStanding: boolean;
}

export interface Wish {
  /** How far the view should step back, or 0 for the usual view. With 0.3, it shows 30% more. */
  back: number;
  /** How far it should look up to the sky, from 0 to 1. */
  up: number;
}

const USUAL: Wish = { back: 0, up: 0 };

/**
 * Lets the view step back for a big moment, slowly, and never while somebody is
 * in the middle of a jump or in danger.
 */
export class WideView {
  private readonly backSpring = new SoftSpring();
  private readonly upSpring = new SoftSpring();
  private goal: Wish = USUAL;

  get back(): number {
    return Math.max(0, this.backSpring.value);
  }

  get up(): number {
    return this.upSpring.value;
  }

  update(seconds: number, wish: Wish, { isInDanger, isStanding }: Surroundings): void {
    if (isInDanger) this.goal = USUAL;
    // The distance to a ledge must not change while you are on the way to it.
    else if (isStanding) this.goal = wish;
    const pull = isInDanger ? WIDE_VIEW.hurry : this.goal.back > this.back ? WIDE_VIEW.opening : WIDE_VIEW.closing;
    this.backSpring.step(this.goal.back, pull, seconds);
    this.upSpring.step(this.goal.up, pull, seconds);
  }

  /** Straight to a wide view, for an arrival. */
  beginAt(back: number): void {
    this.backSpring.jumpTo(back);
  }

  /** Straight back to the usual view. */
  stop(): void {
    this.goal = USUAL;
    this.backSpring.jumpTo(0);
    this.upSpring.jumpTo(0);
  }
}
