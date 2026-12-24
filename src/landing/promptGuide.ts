import { LANDING } from '../config/tuning';
import type { Lander, LanderControls } from '../logic/lander';

export type Prompt = 'engine' | 'lean' | 'straighten' | 'climbing';

/**
 * Decides which control hint to show. A hint appears when it is useful, and is
 * gone for good once you have used that control. If you seem to have forgotten
 * the engine when it matters, that one comes back.
 */
export class PromptGuide {
  private engineSeconds = 0;
  private leanSeconds = 0;
  private flightSeconds = 0;
  private lateSeconds = 0;
  private startHeight = Infinity;

  /** A new descent starts, but what the player has learned stays learned. */
  startDescent(startHeight: number): void {
    this.startHeight = startHeight;
    this.flightSeconds = 0;
    this.lateSeconds = 0;
  }

  /** @param isUrgent means that it is high time to brake. */
  choose(lander: Lander, controls: LanderControls, isUrgent: boolean, seconds: number): Prompt | null {
    this.flightSeconds += seconds;
    if (controls.thrust) this.engineSeconds += seconds;
    if (controls.turn !== 0) this.leanSeconds += seconds;
    this.lateSeconds = isUrgent && !controls.thrust ? this.lateSeconds + seconds : 0;

    if (controls.thrust && lander.height > this.startHeight + 60) return 'climbing';

    const isLeaningLow = controls.turn !== 0 && lander.height < LANDING.closeHeight;
    if (isLeaningLow && Math.abs(lander.tilt) > LANDING.safeTilt) return 'straighten';

    const knowsEngine = this.engineSeconds > 0.5;
    if (this.lateSeconds > 0.5) return 'engine';
    if (!knowsEngine) return this.flightSeconds > 0.6 ? 'engine' : null;

    const isOffCourse = Math.abs(lander.vx) > 12 || Math.abs(lander.x) > LANDING.lightsHalfWidth;
    if (this.leanSeconds < 0.4 && isOffCourse && lander.height > 150) return 'lean';
    return null;
  }
}
