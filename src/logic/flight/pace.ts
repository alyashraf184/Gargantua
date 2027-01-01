import { FLIGHT } from '../../config/flightTuning';
import { between, clamp01, ramp } from '../ease';

/**
 * How fast the ship flies, compared with its usual pace. You decide that yourself: the farther
 * to the right you go, the faster you fly. Whoever holds back gets more time to look.
 *
 * @param x where the ship is in the picture
 */
export function paceAt(x: number): number {
  const { room, startX, pace } = FLIGHT;
  if (x <= startX) return between(pace.slowest, 1, clamp01((x - room.left) / (startX - room.left)));
  return between(1, pace.fastest, clamp01((x - startX) / (room.right - startX)));
}

/**
 * Fast ships need to see farther. So the view moves ahead of the ship, and there is always
 * enough time to steer. In pixels.
 *
 * @param pace the speed of the ship, compared with its usual one
 */
export function leadAt(pace: number): number {
  return FLIGHT.looksAhead * ramp(pace, 1, FLIGHT.pace.fastest);
}

/**
 * How hard the ship brakes for a flare. The giants wait at a certain place, so the braking way
 * has to be just as long as always, however fast somebody was.
 */
export function brakeFor(speed: number, usual: number): number {
  const { flareSpeed, throttle } = FLIGHT;
  return throttle * Math.max(0.5, (speed - flareSpeed) / (usual - flareSpeed));
}
