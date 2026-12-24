import { RESTING_LEGS } from '../art/ship';

/** The legs are springs: they give way when the ship touches down, then settle. */
export class LegSpring {
  /** 0 is stretched, 1 is fully pressed. */
  compression = 0;
  private speed = 0;

  /** The feet hit the ground at this speed. */
  hit(fallSpeed: number): void {
    this.speed += Math.min(14, 3 + fallSpeed * 0.09);
  }

  update(isOnGround: boolean, seconds: number): void {
    const target = isOnGround ? RESTING_LEGS : 0;
    this.speed += ((target - this.compression) * 210 - this.speed * 15) * seconds;
    this.compression += this.speed * seconds;
    if (this.compression < 0 || this.compression > 1) {
      this.compression = Math.min(1, Math.max(0, this.compression));
      this.speed = 0;
    }
  }
}
