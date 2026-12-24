/** Gets the seconds since the last frame. Returns true once it is finished. */
type Step = (seconds: number) => boolean;

/**
 * Plays the ending like a stage play: each part waits for the one before it.
 *
 * All waiting goes through here and not through the browser's own timers. That
 * way pausing is easy: when no time passes in here, nothing goes on.
 */
export class Director {
  isPaused = false;
  private readonly running = new Map<Step, () => void>();

  /** Call this once per frame. */
  update(seconds: number): void {
    if (this.isPaused) return;
    for (const [step, finish] of [...this.running]) {
      if (step(seconds)) {
        this.running.delete(step);
        finish();
      }
    }
  }

  /** Runs a step every frame. The promise comes true when the step is done. */
  play(step: Step): Promise<void> {
    return new Promise((finish) => this.running.set(step, finish));
  }

  /** Runs for a number of seconds, and says how many have passed so far. */
  playFor(length: number, step: (passed: number) => void): Promise<void> {
    let passed = 0;
    return this.play((seconds) => {
      passed = Math.min(length, passed + seconds);
      step(passed);
      return passed >= length;
    });
  }

  wait(length: number): Promise<void> {
    return this.playFor(length, () => {});
  }
}
