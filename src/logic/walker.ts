import { MOVE } from '../config/tuning';
import { gravityInPixels, walkSpeed } from './gravity';
import { isOverLedge, ledgeY, type Terrain } from './terrain';

/**
 * How the explorer moves. This file knows nothing about pictures or the
 * keyboard, so tests can walk and jump through a whole planet in milliseconds.
 */

export interface WalkerInput {
  direction: -1 | 0 | 1;
  /** True only on the tick when jump was pressed. */
  jump: boolean;
  /** True as long as the jump key is held. Letting go early makes a smaller jump. */
  holdsJump: boolean;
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

/** Feet may hang over a ledge's end by this much. */
const LEDGE_MARGIN = 8;
/** If the body ends up inside a wall it is nudged out this far per tick. */
const MAX_NUDGE = 3;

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
  return {
    x,
    y: terrain.groundY(x),
    vx: 0,
    vy: 0,
    facing: 1,
    standingOn: 'ground',
    coyote: 0,
    jumpBuffer: 0,
    jumpedFrom: terrain.groundY(x),
  };
}

/** Move the walker forward by one small tick. It changes the walker in place. */
export function stepWalker(
  walker: Walker,
  input: WalkerInput,
  body: WalkerBody,
  terrain: Terrain,
  seconds: number,
): WalkerEvents {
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
  stopAtCliffs(walker, terrain);
  stopAtWorldEdge(walker, terrain);

  if (walker.standingOn === null) {
    const isHighEnough = walker.jumpedFrom - walker.y > MOVE.shortestJump;
    const endsEarly = !input.holdsJump && walker.vy < 0 && isHighEnough;
    const gravity = body.gravity * (endsEarly ? MOVE.shortJumpPull : 1);
    // The extra half-step keeps the jump height exact at any tick rate.
    walker.y += walker.vy * seconds + 0.5 * gravity * seconds ** 2;
    walker.vy += gravity * seconds;
    events.landingSpeed = tryToLand(walker, terrain, fromX, fromY);
  } else {
    followSurface(walker, terrain);
  }
  return events;
}

function changeSpeed(
  walker: Walker,
  input: WalkerInput,
  body: WalkerBody,
  inAir: boolean,
  seconds: number,
): void {
  if (input.direction !== 0) walker.facing = input.direction;
  const target = input.direction * body.walkSpeed;
  const starting = inAir ? MOVE.airAcceleration : body.acceleration;
  const stopping = inAir ? MOVE.airBraking : body.braking;
  const change = (input.direction === 0 ? stopping : starting) * seconds;
  if (walker.vx < target) walker.vx = Math.min(target, walker.vx + change);
  else walker.vx = Math.max(target, walker.vx - change);
}

function stopAtCliffs(walker: Walker, terrain: Terrain): void {
  for (const cliff of terrain.cliffs) {
    // Walls that end near our feet are walked over instead.
    if (cliff.top >= walker.y - MOVE.stepUp) continue;
    const openSide = cliff.highSide === 'right' ? -1 : 1;
    const closest = cliff.x + openSide * MOVE.bodyHalfWidth;
    const overlap = (closest - walker.x) * openSide;
    if (overlap <= 0 || overlap > MOVE.bodyHalfWidth * 2) continue;
    walker.x += openSide * Math.min(overlap, MAX_NUDGE);
    if (walker.vx * openSide < 0) walker.vx = 0;
  }
}

function stopAtWorldEdge(walker: Walker, terrain: Terrain): void {
  const left = MOVE.bodyHalfWidth;
  const right = terrain.width - MOVE.bodyHalfWidth;
  if (walker.x < left || walker.x > right) {
    walker.x = Math.min(right, Math.max(left, walker.x));
    walker.vx = 0;
  }
}

/** Returns the falling speed if the feet touched something, otherwise 0. */
function tryToLand(walker: Walker, terrain: Terrain, fromX: number, fromY: number): number {
  let landingY = Infinity;
  let landingOn: Walker['standingOn'] = null;

  const ground = terrain.groundY(walker.x);
  if (walker.y >= ground) {
    landingY = ground;
    landingOn = 'ground';
  }
  if (walker.vy >= 0) {
    terrain.ledges.forEach((ledge, index) => {
      if (!isOverLedge(ledge, walker.x, LEDGE_MARGIN)) return;
      const top = ledgeY(ledge, walker.x);
      const wasAbove = fromY <= ledgeY(ledge, fromX) + 1;
      if (wasAbove && walker.y >= top && top < landingY) {
        landingY = top;
        landingOn = index;
      }
    });
  }
  if (landingOn === null) return 0;

  const speed = Math.max(1, walker.vy);
  walker.y = landingY;
  walker.vy = 0;
  walker.standingOn = landingOn;
  return speed;
}

/** Keep the feet on the ground or ledge, or start falling if it ended. */
function followSurface(walker: Walker, terrain: Terrain): void {
  let bestY = Infinity;
  let bestOn: Walker['standingOn'] = null;
  const consider = (y: number, on: 'ground' | number): void => {
    const inReach = y >= walker.y - MOVE.stepUp && y <= walker.y + MOVE.stickDown;
    if (inReach && y < bestY) {
      bestY = y;
      bestOn = on;
    }
  };

  consider(terrain.groundY(walker.x), 'ground');
  terrain.ledges.forEach((ledge, index) => {
    if (isOverLedge(ledge, walker.x, LEDGE_MARGIN)) consider(ledgeY(ledge, walker.x), index);
  });

  walker.standingOn = bestOn;
  if (bestOn === null) walker.vy = 0;
  else walker.y = bestY;
}
