import { LANDING } from '../config/tuning';

/**
 * How the ship flies, and how a touchdown is judged. No pictures and no
 * keyboard in here, so tests can fly thousands of landings in a second.
 */

export interface Lander {
  /** Sideways position. 0 is right between the landing lights. */
  x: number;
  /** Height of the feet above the ground. 0 means touchdown. */
  height: number;
  /** Sideways speed. Positive moves right. */
  vx: number;
  /** Speed upward. Negative means falling. */
  vy: number;
  /** Lean in degrees. 0 is upright, positive leans right. */
  tilt: number;
  /** How fast the lean changes, in degrees per second. */
  spin: number;
}

/** The only two things a pilot can do. The autopilot has nothing more. */
export interface LanderControls {
  turn: -1 | 0 | 1;
  thrust: boolean;
}

export type LandingFault = 'too-fast' | 'too-sideways' | 'too-tilted';

export interface Touchdown {
  safe: boolean;
  /** Everything that was over its limit, the worst one first. */
  faults: LandingFault[];
  fallSpeed: number;
  soft: boolean;
  betweenLights: boolean;
}

/** What the speed gauge says. */
export type SpeedAdvice =
  /** Slow enough to land. */
  | 'safe'
  /** Too fast for landing, but there is plenty of room left to slow down. */
  | 'too-fast'
  /** Fire the engine now. */
  | 'brake';

const DEGREES = Math.PI / 180;

/** The planet's pull while landing, in pixels per second, every second. */
export function landingGravity(relativeGravity: number): number {
  return relativeGravity * LANDING.gravityAtOneG;
}

/** The push of the engine. Always the same multiple of the local pull. */
export function landingThrust(relativeGravity: number): number {
  return landingGravity(relativeGravity) * LANDING.thrustToGravity;
}

export interface DescentOptions {
  relativeGravity: number;
  /** Later planets drift a little more. 1 is the first one. */
  visitOrder: number;
  /** 0 for the first try. Later tries start lower and from the other side. */
  attempt: number;
}

/** Where the first try begins. Heavier planets start higher, because you fall faster. */
export function startHeight(relativeGravity: number): number {
  return LANDING.startHeight + LANDING.startHeightPerG * relativeGravity;
}

export function startDescent({ relativeGravity, visitOrder, attempt }: DescentOptions): Lander {
  const side = attempt % 2 === 0 ? -1 : 1;
  const share = attempt === 0 ? 1 : LANDING.retryShare;
  const drift = LANDING.startDrift + LANDING.startDriftPerVisit * visitOrder;
  return {
    x: side * LANDING.startOffset * share,
    height: startHeight(relativeGravity) * share,
    vx: -side * Math.min(drift, LANDING.startDriftMost) * share,
    vy: -LANDING.startFallSpeed,
    tilt: 0,
    spin: 0,
  };
}

/** Fly one small tick. Changes the lander in place. */
export function stepLander(
  lander: Lander,
  controls: LanderControls,
  relativeGravity: number,
  seconds: number,
): void {
  turnShip(lander, controls.turn, seconds);

  let pushX = 0;
  let pushY = -landingGravity(relativeGravity);
  if (controls.thrust) {
    const thrust = landingThrust(relativeGravity);
    pushX += Math.sin(lander.tilt * DEGREES) * thrust;
    pushY += Math.cos(lander.tilt * DEGREES) * thrust;
  }
  pushX += sidePush(lander, relativeGravity);
  pushY += ceilingPush(lander, relativeGravity);

  // The extra half-step gives the same flight at any tick rate.
  lander.x += lander.vx * seconds + 0.5 * pushX * seconds ** 2;
  lander.height += lander.vy * seconds + 0.5 * pushY * seconds ** 2;
  lander.vx += pushX * seconds;
  lander.vy += pushY * seconds;
  lander.height = Math.max(0, lander.height);
}

function turnShip(lander: Lander, turn: -1 | 0 | 1, seconds: number): void {
  // Without a key the wish is "upright", and slower the closer it already is.
  const upright = clamp(-lander.tilt * 3, -LANDING.uprightSpeed, LANDING.uprightSpeed);
  const wanted = turn === 0 ? upright : turn * LANDING.turnSpeed;
  const change = LANDING.turnResponse * seconds;
  lander.spin += clamp(wanted - lander.spin, -change, change);
  lander.tilt += lander.spin * seconds;
  if (Math.abs(lander.tilt) > LANDING.mostTilt) {
    lander.tilt = Math.sign(lander.tilt) * LANDING.mostTilt;
    lander.spin = 0;
  }
}

/** Past the flat ground a soft push, stronger further out, leads the ship back. */
function sidePush(lander: Lander, relativeGravity: number): number {
  const outside = Math.abs(lander.x) - LANDING.flatHalfWidth * 0.8;
  if (outside <= 0) return 0;
  const inward = -Math.sign(lander.x);
  const isLeaving = lander.vx * inward < 0;
  const strength = Math.min(3, outside / 60) * (isLeaving ? 1.6 : 0.5);
  // Where the engine is stronger, the push has to be stronger as well.
  return inward * LANDING.sidePush * strength * Math.max(1, relativeGravity);
}

/** Above the start height the way up gets slower and slower. The planet is the other way. */
function ceilingPush(lander: Lander, relativeGravity: number): number {
  const above = lander.height - startHeight(relativeGravity);
  if (above <= 0 || lander.vy <= 0) return 0;
  // The cap keeps one tick from ever turning "up" into "down".
  return -lander.vy * Math.min(60, above / LANDING.ceilingSoftness);
}

/** Look at how the ship touched the ground. */
export function judgeTouchdown(lander: Lander): Touchdown {
  const fallSpeed = Math.max(0, -lander.vy);
  const checks: { fault: LandingFault; share: number }[] = [
    { fault: 'too-fast', share: fallSpeed / LANDING.safeFallSpeed },
    { fault: 'too-sideways', share: Math.abs(lander.vx) / LANDING.safeDrift },
    { fault: 'too-tilted', share: Math.abs(lander.tilt) / LANDING.safeTilt },
  ];
  const faults = checks
    .filter(({ share }) => share > 1)
    .sort((a, b) => b.share - a.share)
    .map(({ fault }) => fault);
  return {
    safe: faults.length === 0,
    faults,
    fallSpeed,
    soft: fallSpeed < LANDING.softFallSpeed,
    betweenLights: Math.abs(lander.x) <= LANDING.lightsHalfWidth,
  };
}

/**
 * The speed gauge looks a moment ahead and asks: "If the pilot does nothing for
 * another second, can the engine still save this landing?" If not, it is time
 * to brake. So the warning always comes early enough for a person to react.
 */
export function speedAdvice(lander: Lander, relativeGravity: number): SpeedAdvice {
  const fall = Math.max(0, -lander.vy);
  const pull = landingGravity(relativeGravity);
  const wait = LANDING.warningSeconds;

  // Capped at low speed, or a heavy planet would keep the warning on even while
  // hovering. A ship that is falling already gets the full second.
  const gain = Math.min(pull * wait, Math.max(0.85 * LANDING.safeFallSpeed, fall));
  const fallSoon = fall + gain;
  const heightSoon = lander.height - fall * wait;
  const fallAtGround = Math.sqrt(fall ** 2 + 2 * pull * lander.height);
  const isTooLate =
    heightSoon > 0
      ? brakingHeight(fallSoon, relativeGravity, lander.tilt) > heightSoon
      : fallAtGround > LANDING.safeFallSpeed;
  if (isTooLate) return 'brake';
  return fall <= LANDING.safeFallSpeed ? 'safe' : 'too-fast';
}

/**
 * The word next to the ship. Close to the ground, "safe" has to mean that you can
 * really touch down like this, so there it also minds sliding and leaning.
 */
export function landingAdvice(lander: Lander, relativeGravity: number): SpeedAdvice | LandingFault {
  const advice = speedAdvice(lander, relativeGravity);
  if (advice !== 'safe' || lander.height > LANDING.closeHeight) return advice;
  return judgeTouchdown(lander).faults[0] ?? 'safe';
}

/** Is this going so well that nobody needs to watch any more? */
export function isUnderControl(lander: Lander, relativeGravity: number): boolean {
  return Math.abs(lander.vx) < LANDING.safeDrift && speedAdvice(lander, relativeGravity) !== 'brake';
}

/** How much height a full burn needs to get down to a safe speed. Leaning wastes some of it. */
function brakingHeight(fallSpeed: number, relativeGravity: number, tilt: number): number {
  if (fallSpeed <= LANDING.safeFallSpeed) return 0;
  const upright = Math.cos(tilt * DEGREES);
  const braking = landingThrust(relativeGravity) * upright - landingGravity(relativeGravity);
  if (braking <= 0) return Infinity;
  return (fallSpeed ** 2 - LANDING.safeFallSpeed ** 2) / (2 * braking);
}

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}
