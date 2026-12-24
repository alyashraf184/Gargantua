import { LANDING } from '../config/tuning';
import type { ShipPose } from './landingWorld';

type Place = Pick<ShipPose, 'x' | 'height'>;

/** How fast the wind rushes past on the way up. Only for the eye. */
const WIND = 600;

/**
 * The way back up after a bump, with a soft start and a soft end. At the end the
 * ship is exactly where the new descent begins, so nothing jumps.
 */
export function liftPose(from: Place, to: Place, seconds: number): ShipPose & { isDone: boolean } {
  const share = Math.min(1, seconds / LANDING.retrySeconds);
  const ease = share * share * (3 - 2 * share);
  const isDone = share === 1;
  return {
    x: from.x + (to.x - from.x) * ease,
    height: from.height + (to.height - from.height) * ease,
    tilt: 0,
    fallSpeed: isDone ? 0 : -WIND,
    flame: 1,
    isDone,
  };
}
