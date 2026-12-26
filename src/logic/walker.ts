import { JET, UPDRAFT } from '../config/adventureTuning';
import { MOVE } from '../config/tuning';
import { followSurface, stopAtCeilings, stopAtSides, tryToLand } from './collisions';
import { gravityInPixels, walkSpeed } from './gravity';
import { swim } from './swimming';
import type { Terrain } from './terrain';

/**
 * How the explorer moves. This file knows nothing about pictures or the
 * keyboard, so tests can walk and jump through a whole planet in milliseconds.
 */

export interface WalkerInput {
  direction: -1 | 0 | 1;
  /** True only on the tick when jump was pressed. */
  jump: boolean;
  /**
   * True as long as the jump key is held. Letting go early makes a smaller jump.
   * Under water and in thick air, this key brings you up.
   */
  holdsJump: boolean;
  /** True as long as the key for down is held. It only matters under water and in thick air. */
  dives?: boolean;
  /** How fast the wind carries the body along. Below zero is to the left. */
  push?: number;
  /** How fast rising air carries the body up. Boots on the ground do not notice it. */
  lift?: number;
  /** True while the jetpack burns. */
  isJetting?: boolean;
}

export interface Walker {
  /** Position of the feet. */
  x: number;
  y: number;
  /** Speed in pixels per second. A negative vy means going up. */
  vx: number;
  vy: number;
  facing: -1 | 1;
  /** What the feet are on: the ground, a ledge (by number), or nothing. */
  standingOn: 'ground' | number | null;
  /** Seconds left in which a late jump still works. */
  coyote: number;
  /** Seconds left in which an early jump press still counts. */
  jumpBuffer: number;
  /** Where the feet left the ground in the latest jump. */
  jumpedFrom: number;
  /** For how long the key for up was held at the surface of the water. */
  waitsToLeap: number;
}

/** How one planet makes you move. */
export interface WalkerBody {
  gravity: number;
  walkSpeed: number;
  acceleration: number;
  braking: number;
}

export interface WalkerEvents {
  jumped: boolean;
  /** Falling speed at touchdown, or 0 if nothing landed on this tick. */
  landingSpeed: number;
}

export function createBody(
  relativeGravity: number,
  grip: { start: number; stop: number },
): WalkerBody {
  return {
    gravity: gravityInPixels(relativeGravity),
    walkSpeed: walkSpeed(relativeGravity),
    acceleration: MOVE.acceleration * grip.start,
    braking: MOVE.braking * grip.stop,
  };
}

export function createWalker(terrain: Terrain, x: number): Walker {
  const walker: Walker = {
    x,
    y: terrain.groundY(x),
    vx: 0,
    vy: 0,
    facing: 1,
    standingOn: 'ground',
    coyote: 0,
    jumpBuffer: 0,
    jumpedFrom: terrain.groundY(x),
    waitsToLeap: 0,
  };
  // In a sky without ground, this is a deck.
  followSurface(walker, terrain);
  return walker;
}

/**
 * Something throws the body into the air. This was not a jump, so letting go of
 * the jump key does not end it early.
 */
export function throwUp(walker: Walker, speed: number): void {
  walker.vy = -speed;
  walker.standingOn = null;
  walker.coyote = 0;
  walker.jumpedFrom = -Infinity;
}

/** Move the walker forward by one small tick. It changes the walker in place. */
export function stepWalker(
  walker: Walker,
  input: WalkerInput,
  body: WalkerBody,
  terrain: Terrain,
  seconds: number,
): WalkerEvents {
  if (terrain.carries(walker)) return swim(walker, input, terrain, seconds);
  const events: WalkerEvents = { jumped: false, landingSpeed: 0 };
  const inAir = walker.standingOn === null;

  walker.coyote = inAir ? Math.max(0, walker.coyote - seconds) : MOVE.coyoteSeconds;
  walker.jumpBuffer = input.jump
    ? MOVE.jumpBufferSeconds
    : Math.max(0, walker.jumpBuffer - seconds);

  changeSpeed(walker, input, body, inAir, seconds);

  if (walker.jumpBuffer > 0 && walker.coyote > 0) {
    walker.vy = -MOVE.takeoffSpeed;
    walker.standingOn = null;
    walker.jumpedFrom = walker.y;
    walker.coyote = 0;
    walker.jumpBuffer = 0;
    events.jumped = true;
  }

  const fromX = walker.x;
  const fromY = walker.y;
  walker.x += walker.vx * seconds;
  stopAtSides(walker, terrain);

  if (walker.standingOn === null) {
    const gravity = pullOn(walker, input, body);
    // The extra half-step keeps the jump height exact at any tick rate.
    walker.y += walker.vy * seconds + 0.5 * gravity * seconds ** 2;
    walker.vy += gravity * seconds;
    stopAtCeilings(walker, terrain, fromY);
    events.landingSpeed = tryToLand(walker, terrain, fromX, fromY);
  } else {
    followSurface(walker, terrain);
  }
  return events;
}

/** What pulls the body down in the air. Below zero, the jetpack or the rising air wins. */
function pullOn(walker: Walker, input: WalkerInput, body: WalkerBody): number {
  if (input.isJetting) return walker.vy > -JET.speed ? -JET.power : body.gravity;
  if (input.lift) return walker.vy > -input.lift ? -UPDRAFT.power : body.gravity;
  const isHighEnough = walker.jumpedFrom - walker.y > MOVE.shortestJump;
  const endsEarly = !input.holdsJump && walker.vy < 0 && isHighEnough;
  return body.gravity * (endsEarly ? MOVE.shortJumpPull : 1);
}

function changeSpeed(
  walker: Walker,
  input: WalkerInput,
  body: WalkerBody,
  inAir: boolean,
  seconds: number,
): void {
  if (input.direction !== 0) walker.facing = input.direction;
  const target = input.direction * body.walkSpeed + (input.push ?? 0);
  const starting = inAir ? MOVE.airAcceleration : body.acceleration;
  const stopping = inAir ? MOVE.airBraking : body.braking;
  const change = (input.direction === 0 ? stopping : starting) * seconds;
  if (walker.vx < target) walker.vx = Math.min(target, walker.vx + change);
  else walker.vx = Math.max(target, walker.vx - change);
}
