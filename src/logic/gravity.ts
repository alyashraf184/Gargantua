import { MOVE } from '../config/tuning';

/**
 * How strong a planet pulls, compared with Earth.
 *
 * More mass pulls harder. A wider planet puts you further from its center,
 * which weakens the pull, and it does so twice over. That is why the radius is
 * squared.
 */
export function relativeGravity(massEarths: number, radiusEarths: number): number {
  return massEarths / radiusEarths ** 2;
}

/** The same pull in game units: pixels per second, gained every second. */
export function gravityInPixels(relative: number): number {
  return relative * MOVE.gravityAtOneG;
}

/** The highest point of a jump, in pixels, if you take off at MOVE.takeoffSpeed. */
export function jumpHeight(relative: number): number {
  return MOVE.takeoffSpeed ** 2 / (2 * gravityInPixels(relative));
}

/** Walking is a little slower where you are heavy, and quicker where you are light. */
export function walkSpeed(relative: number): number {
  return MOVE.walkSpeedAtOneG * relative ** MOVE.walkSpeedGravityPower;
}
