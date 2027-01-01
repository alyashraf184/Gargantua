import type { RhythmPlan } from '../../data/adventure';

export type Stage =
  | 'quiet'
  /** It is coming. There is still time to get ready. */
  | 'warning'
  | 'here';

export interface RhythmTimes {
  warningSeconds: number;
  hereSeconds: number;
  /** After losing all hearts there is at least this much peace. */
  quietAfterRestart: number;
}

/**
 * The rhythm of a danger that comes and goes, such as the flares of a star: a
 * long quiet time, a warning, and then it is here for a moment.
 */
export class Rhythm {
  stage: Stage = 'quiet';
  /** Seconds until the next stage. */
  left: number;

  constructor(
    private readonly plan: RhythmPlan,
    private readonly times: RhythmTimes,
  ) {
    this.left = plan.first;
  }

  /** Its time has come, but it lets somebody else finish first. */
  get isDue(): boolean {
    return this.stage === 'quiet' && this.left <= 0;
  }

  /**
   * @param mayBegin false if the next warning has to wait, because something else is going on
   * @returns the new stage, at the moment when it changes.
   */
  step(seconds: number, mayBegin = true): Stage | undefined {
    this.left -= seconds;
    if (this.left > 0 || (this.stage === 'quiet' && !mayBegin)) return undefined;
    if (this.stage === 'quiet') this.enter('warning', this.times.warningSeconds);
    else if (this.stage === 'warning') this.enter('here', this.times.hereSeconds);
    else this.enter('quiet', this.plan.every);
    return this.stage;
  }

  /** It is here now, and it does not go away until somebody calls calmDown. */
  stay(): void {
    if (this.stage !== 'here') this.enter('here', Infinity);
  }

  /** Nobody should wake up in the middle of it. */
  calmDown(): void {
    this.enter('quiet', Math.max(this.times.quietAfterRestart, this.stage === 'quiet' ? this.left : 0));
  }

  private enter(stage: Stage, seconds: number): void {
    this.stage = stage;
    this.left = seconds;
  }
}
