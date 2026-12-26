import { FLY, MOVE, SWIM } from '../config/tuning';
import { followSurface, liftOverEdges, stopAtCeilings, stopAtSides, tryToLand } from './collisions';
import type { Terrain } from './terrain';
import type { Walker, WalkerEvents, WalkerInput } from './walker';

/**
 * How the explorer moves under water, and in a sky with air as thick as soup.
 * Something carries the body, so it does not matter how strong the planet pulls:
 * without a key you simply float where you are.
 */
export function swim(walker: Walker, input: WalkerInput, terrain: Terrain, seconds: number): WalkerEvents {
  const events: WalkerEvents = { jumped: false, landingSpeed: 0 };
  const { floatLine } = terrain;
  const medium = terrain.sky ? FLY : SWIM;

  if (input.direction !== 0) walker.facing = input.direction;
  walker.coyote = 0;
  walker.jumpBuffer = input.jump ? MOVE.jumpBufferSeconds : Math.max(0, walker.jumpBuffer - seconds);
  const isAtSurface = terrain.canLeapFrom(walker.y);
  walker.waitsToLeap = isAtSurface && input.holdsJump ? walker.waitsToLeap + seconds : 0;
  const wantsOut = walker.waitsToLeap > SWIM.leapsAfterSeconds;
  if (isAtSurface && (walker.jumpBuffer > 0 || wantsOut)) {
    leap(walker, terrain);
    events.jumped = true;
    return events;
  }

  const across = input.direction * medium.across + (input.push ?? 0);
  const down = wishDown(walker, input, terrain, medium);
  walker.vx = towards(walker.vx, across, input.direction !== 0, medium, seconds);
  walker.vy = towards(walker.vy, down, down !== 0, medium, seconds);

  const { x: fromX } = walker;
  walker.x += walker.vx * seconds;
  stopAtSides(walker, terrain);
  liftOverEdges(walker, terrain);
  const { y: fromY } = walker;

  if (walker.standingOn !== null && down >= 0) {
    followSurface(walker, terrain);
    return events;
  }
  walker.standingOn = null;
  walker.y += walker.vy * seconds;
  stopAtCeilings(walker, terrain, fromY);
  if (walker.vy < 0 && walker.y < floatLine) {
    // The head is out of the water, or the air gets too thin. Nobody gets higher.
    walker.y = Math.min(fromY, floatLine);
    walker.vy = 0;
  }
  events.landingSpeed = tryToLand(walker, terrain, fromX, fromY);
  return events;
}

/** A jump out of the water, onto the ice or just for fun. */
function leap(walker: Walker, { sea = 0 }: Terrain): void {
  walker.y = Math.min(walker.y, sea + SWIM.depth);
  walker.vy = -MOVE.takeoffSpeed;
  walker.standingOn = null;
  walker.jumpedFrom = walker.y;
  walker.jumpBuffer = 0;
  walker.waitsToLeap = 0;
}

type Medium = typeof SWIM | typeof FLY;

/** How fast the keys want to go down. Below zero is up. */
function wishDown(
  { y, standingOn }: Walker,
  { dives, holdsJump }: WalkerInput,
  terrain: Terrain,
  medium: Medium,
): number {
  if (terrain.sky && y > terrain.sky.bottom) return -FLY.riseSpeed;
  if (dives) return medium.down;
  if (holdsJump) return -medium.up;
  return standingOn === null && terrain.isLifting(y) ? -SWIM.riseSpeed : 0;
}

/** Arms, legs or wings speed you up. What carries you also slows you down, and the faster you are the more. */
function towards(speed: number, wish: number, isTrying: boolean, medium: Medium, seconds: number): number {
  const isTooFast = Math.abs(speed) > Math.abs(wish) || speed * wish < 0;
  const change = (isTrying ? medium.power : medium.drag) + (isTooFast ? Math.abs(speed) * medium.dragPerSpeed : 0);
  return speed < wish ? Math.min(wish, speed + change * seconds) : Math.max(wish, speed - change * seconds);
}
