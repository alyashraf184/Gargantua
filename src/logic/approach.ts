import { ENDING } from '../config/tuning';
import { between, clamp01, ramp } from './ease';
import type { Point } from './lens';

/**
 * The last flight: how big the dark circle looks, and how far you can steer.
 * There is no way to fail here. The path always ends in the same calm place.
 */

/** 0 at the start of the flight and 1 at the end, with a slow start and stop. */
export function flightShare(seconds: number): number {
  const share = clamp01(seconds / ENDING.flightSeconds);
  return share - (0.8 * Math.sin(2 * Math.PI * share)) / (2 * Math.PI);
}

/**
 * Radius of the dark circle, in pixels. It grows by the same factor every
 * second instead of by the same number of pixels. That is how real things look
 * when you get closer, and it never seems to jump at you.
 */
export function darkRadiusAt(seconds: number): number {
  const growth = ENDING.endDarkRadius / ENDING.startDarkRadius;
  return ENDING.startDarkRadius * growth ** flightShare(seconds);
}

/** How much of the steering room is left: all of it, until the ship lines up. */
export function steerRoomAt(seconds: number): number {
  const lineUpFrom = ENDING.flightSeconds - ENDING.lineUpSeconds;
  return 1 - ramp(seconds, lineUpFrom, ENDING.flightSeconds - 3);
}

/** Where the ship is, compared with the straight line to the dark circle. */
export class Steering {
  readonly offset: Point = { x: 0, y: 0 };
  /** Follows the keys at once, and the ship follows this. It makes turns soft. */
  private readonly aim: Point = { x: 0, y: 0 };

  /**
   * @param wish  -1, 0 or 1 for each direction, from the keys
   * @param room  0 to 1, from steerRoomAt()
   */
  update(wish: Point, room: number, seconds: number): void {
    // Each step closes a share of the distance that is left. The closer to the
    // limit, the smaller the steps, so the ship can never pass it.
    const share = 1 - Math.exp(-ENDING.steerRate * seconds);
    this.aim.x += (wish.x * room * ENDING.steerRoomX - this.aim.x) * share;
    this.aim.y += (wish.y * room * ENDING.steerRoomY - this.aim.y) * share;
    this.offset.x += (this.aim.x - this.offset.x) * share;
    this.offset.y += (this.aim.y - this.offset.y) * share;
  }
}

/**
 * With reduced motion the flight is a row of still pictures. This gives the
 * moment of the flight that picture number `index` shows.
 */
export function stillPictureSeconds(index: number): number {
  const share = clamp01(index / (ENDING.stillPictures - 1));
  return between(0.12, 1, share) * ENDING.flightSeconds;
}

/** Which still picture is on the screen at a moment of the flight. */
export function stillPictureAt(seconds: number): number {
  const share = clamp01(seconds / ENDING.flightSeconds);
  return Math.min(ENDING.stillPictures - 1, Math.floor(share * ENDING.stillPictures));
}
