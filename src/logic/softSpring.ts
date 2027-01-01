/** Small, equal steps. With long ones, a spring would explode. */
const TICK = 1 / 120;

/** A number that glides to its goal: a soft start, a soft stop, and never too far. */
export class SoftSpring {
  value = 0;
  private speed = 0;

  /** @param pull how firmly it goes there. With 1.5 it needs about three seconds, with 5 less than one. */
  step(goal: number, pull: number, seconds: number): void {
    for (let left = Math.min(seconds, 0.1); left > 0; left -= TICK) {
      const step = Math.min(left, TICK);
      this.speed += (pull * pull * (goal - this.value) - 2 * pull * this.speed) * step;
      this.value += this.speed * step;
    }
    if (Math.abs(goal - this.value) < 0.0004 && Math.abs(this.speed) < 0.001) this.jumpTo(goal);
  }

  jumpTo(value: number): void {
    this.value = value;
    this.speed = 0;
  }
}
