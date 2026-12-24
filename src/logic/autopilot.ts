import { LANDING } from '../config/tuning';
import { landingGravity, landingThrust, type Lander, type LanderControls } from './lander';

/** Fall speed it aims for at the very end. Well below the safe limit. */
const TOUCHDOWN_SPEED = 18;
/** Below this height it only goes down once the ship has stopped sliding sideways. */
const CAREFUL_HEIGHT = 150;
/** How far it leans at most, in degrees. The books in the cabin like it calm. */
const CALM_LEAN = 13;
/** Only if the ship slides sideways too fast to land, it may lean this far. */
const STRONG_LEAN = 24;

/**
 * Lands the ship with the same two controls as a player: lean and engine.
 *
 * It follows a simple plan: "at this height, I want to fall this fast". Falling
 * faster than the plan? Engine on. Slower? Engine off, and glide for a moment.
 */
export class Autopilot {
  private isBurning = false;
  private isSteering = false;
  private turning: -1 | 0 | 1 = 0;

  steer(lander: Lander, relativeGravity: number): LanderControls {
    const pull = landingGravity(relativeGravity);
    const missingDrift = wantedDrift(lander, pull) - lander.vx;
    this.updateEngine(lander, landingThrust(relativeGravity) - pull, missingDrift);
    this.updateTurn(lander, chooseTilt(lander, pull, missingDrift));
    return { turn: this.turning, thrust: this.isBurning };
  }

  private updateEngine(lander: Lander, braking: number, missingDrift: number): void {
    // Planning with less than half of the engine's strength leaves a big reserve.
    let wantedFall = Math.sqrt(TOUCHDOWN_SPEED ** 2 + 2 * 0.42 * braking * lander.height);
    // Leaning only helps while the engine runs, so fall slower and use it now.
    // Two different limits, so it does not change its mind many times a second.
    if (Math.abs(missingDrift) > 14) this.isSteering = true;
    else if (Math.abs(missingDrift) < 4) this.isSteering = false;
    const leansTheRightWay = lander.tilt * Math.sign(missingDrift) > 5;
    if (this.isSteering && leansTheRightWay) wantedFall *= 0.4;
    // Still sliding, close to the ground? Hover until that is fixed.
    const isSliding = Math.abs(lander.vx) > LANDING.safeDrift * 0.5;
    if (isSliding && lander.height < CAREFUL_HEIGHT) wantedFall = 0;

    // The space between "on" and "off" makes long, calm burns instead of a stutter.
    const gap = Math.max(wantedFall * 0.2, braking * 0.25);
    const fall = -lander.vy;
    if (fall > wantedFall) this.isBurning = true;
    else if (fall < wantedFall - gap) this.isBurning = false;
  }

  /** Taps the lean keys like a person would: turn until it fits, then let go. */
  private updateTurn(lander: Lander, wantedTilt: number): void {
    // Look a moment ahead, because the ship needs time to stop turning.
    const error = wantedTilt - (lander.tilt + lander.spin * 0.1);
    if (this.turning !== 0) {
      if (error * this.turning <= 0) this.turning = 0;
    } else if (Math.abs(error) > 2) {
      this.turning = error > 0 ? 1 : -1;
    }
  }
}

/** Head for the landing lights, slower the closer they are, or the ground is. */
function wantedDrift(lander: Lander, pull: number): number {
  const cruise = Math.min(45, Math.sqrt(0.2 * pull * Math.abs(lander.x)), lander.height * 0.1);
  return -Math.sign(lander.x) * cruise;
}

function chooseTilt(lander: Lander, pull: number, missingDrift: number): number {
  const lean = (Math.atan2(missingDrift / 1.6, pull) * 180) / Math.PI;
  // Nearly upright close to the ground.
  const most = Math.abs(lander.vx) > LANDING.safeDrift ? STRONG_LEAN : CALM_LEAN;
  const limit = Math.min(most, 4 + lander.height * 0.06);
  return Math.min(limit, Math.max(-limit, lean));
}
