import { FLIGHT_FLARE } from '../../config/flightTuning';
import type { Stage } from '../adventure/rhythm';
import type { FlarePlace } from './course';

/** Flares on the way. The ship brakes for each of them, so that there is time to hide. */
export class FlareWatch {
  stage: Stage = 'quiet';
  /** Seconds until the next stage. Means nothing while it is quiet. */
  left = 0;
  private next = 0;

  constructor(private readonly plans: readonly FlarePlace[]) {}

  /** @returns the new stage, at the moment when it changes */
  step(seconds: number, distance: number): Stage | undefined {
    if (this.stage === 'quiet') {
      if (this.next >= this.plans.length || this.plans[this.next].at > distance) return undefined;
      this.next++;
      return this.enter('warning', FLIGHT_FLARE.warningSeconds);
    }
    this.left -= seconds;
    if (this.left > 0) return undefined;
    return this.stage === 'warning' ? this.enter('here', FLIGHT_FLARE.hereSeconds) : this.enter('quiet', 0);
  }

  reset(distance: number): void {
    this.enter('quiet', 0);
    this.next = this.plans.filter(({ at }) => at < distance).length;
  }

  private enter(stage: Stage, seconds: number): Stage {
    this.stage = stage;
    this.left = seconds;
    return stage;
  }
}
