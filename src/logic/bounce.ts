import { landingGravity, type Lander } from './lander';

/** The first hop is never faster than this, so it always looks harmless. */
const MOST_HOP_SPEED = 95;
/** Every hop keeps this share of the speed of the one before. */
const SPRINGINESS = 0.42;
/** Hops slower than this are too small to see. */
const LEAST_HOP_SPEED = 12;
/** Always the same small steps, so a slow computer sees the same hops. */
const STEP_SECONDS = 1 / 120;
/** Hops fall faster than a descent. Otherwise they would take forever. */
const HOP_PULL = 3;

/**
 * What the ship does after a hard landing: a few small hops and a wobble, and
 * then it stands still and upright again. Nothing ever breaks.
 */
export class Bounce {
  x: number;
  height = 0;
  tilt: number;
  isResting = false;

  private seconds = 0;
  private vx: number;
  private vy: number;
  private readonly wobble: number;

  constructor(
    impact: Lander,
    private readonly relativeGravity: number,
  ) {
    this.x = impact.x;
    this.tilt = impact.tilt;
    this.vx = impact.vx * 0.5;
    this.vy = Math.min(MOST_HOP_SPEED, 30 + Math.abs(impact.vy) * 0.3);
    this.wobble = Math.abs(impact.tilt) > 7 ? impact.tilt : 7;
  }

  /** Returns how fast the feet hit the ground meanwhile, or 0 if they did not. */
  step(seconds: number): number {
    const count = Math.max(1, Math.round(seconds / STEP_SECONDS));
    let hardest = 0;
    for (let i = 0; i < count; i++) hardest = Math.max(hardest, this.move(seconds / count));
    return hardest;
  }

  private move(seconds: number): number {
    if (this.isResting) return 0;
    this.seconds += seconds;

    // Swing around upright, a little less with every swing.
    const swing = this.wobble * Math.exp(-2.4 * this.seconds);
    this.tilt = swing * Math.cos(8 * this.seconds);

    const isHopping = this.vy !== 0 || this.height > 0;
    if (!isHopping) {
      this.isResting = Math.abs(swing) < 0.2;
      if (this.isResting) this.tilt = 0;
      return 0;
    }

    this.x += this.vx * seconds;
    this.height += this.vy * seconds;
    this.vy -= landingGravity(this.relativeGravity) * HOP_PULL * seconds;
    if (this.height > 0) return 0;

    const hit = -this.vy;
    this.height = 0;
    this.vx *= 0.5;
    this.vy = hit * SPRINGINESS > LEAST_HOP_SPEED ? hit * SPRINGINESS : 0;
    return hit;
  }
}
