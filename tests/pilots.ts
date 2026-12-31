import { LANDING } from '../src/config/tuning';
import { PLANETS } from '../src/data/planets';
import {
  judgeTouchdown,
  speedAdvice,
  stepLander,
  type Lander,
  type LanderControls,
} from '../src/logic/lander';
import { gravityOf } from './helpers';

/** Everything the landing tests share: places to land, ways to fly, and pilots. */

export const LANDING_TICK = 1 / LANDING.ticksPerSecond;
export const COAST: LanderControls = { turn: 0, thrust: false };
export const BURN: LanderControls = { turn: 0, thrust: true };

/** The real planets, plus a very light and a very heavy made-up one. */
export const REAL_WORLDS = PLANETS.map((planet) => ({
  name: planet.name,
  gravity: gravityOf(planet),
  visitOrder: planet.visitOrder,
}));
export const WORLDS = [
  ...REAL_WORLDS,
  { name: 'a feather-light planet', gravity: 0.1, visitOrder: 1 },
  { name: 'a very heavy planet', gravity: 3, visitOrder: 4 },
];

export interface Pilot {
  steer(lander: Lander, relativeGravity: number): LanderControls;
}

/** A ship that hangs still in the air, except for the changes you ask for. */
export function still(changes: Partial<Lander> = {}): Lander {
  return { x: 0, height: 500, vx: 0, vy: 0, tilt: 0, spin: 0, ...changes };
}

/** Fly until the feet touch the ground, and report how it went. */
export function land(lander: Lander, relativeGravity: number, pilot: Pilot) {
  let seconds = 0;
  let mostTilt = 0;
  while (lander.height > 0 && seconds < 200) {
    stepLander(lander, pilot.steer(lander, relativeGravity), relativeGravity, LANDING_TICK);
    mostTilt = Math.max(mostTilt, Math.abs(lander.tilt));
    seconds += LANDING_TICK;
  }
  return { seconds, mostTilt, touchdown: judgeTouchdown(lander) };
}

/**
 * A stand-in for a person. It sees everything a moment late, and it only knows
 * what the screen shows: the word on the speed gauge, the drift and the height.
 *
 * Its whole plan: engine on when the gauge says "brake", let go once the speed
 * is comfortable, and lean against the drift while the engine is running.
 */
export class SlowHuman implements Pilot {
  private readonly memory: { at: number; lander: Lander }[] = [];
  private isBurning = false;
  private looks = 0;

  /**
   * @param clock says how many seconds have passed. Without one, every look is one tick of the
   * game. That is only true in fast tests. In a real browser a look takes as long as it takes, and
   * a pilot who counts looks would get slower and slower on a busy computer.
   */
  constructor(
    private readonly reactionSeconds: number,
    private readonly clock = (): number => this.looks++ / LANDING.ticksPerSecond,
  ) {}

  steer(now: Lander, relativeGravity: number): LanderControls {
    const at = this.clock();
    this.memory.push({ at, lander: { ...now } });
    // Computers are not exact with numbers like these, so a tiny bit less is also enough.
    const longAgo = at - this.reactionSeconds + 1e-6;
    while (this.memory.length > 1 && this.memory[1]!.at <= longAgo) this.memory.shift();
    const seen = this.memory[0]!.lander;

    if (speedAdvice(seen, relativeGravity) === 'brake') this.isBurning = true;
    else if (-seen.vy < LANDING.safeFallSpeed * 0.5) this.isBurning = false;

    const isDrifting = Math.abs(seen.vx) > LANDING.safeDrift * 0.4;
    const mayLean = this.isBurning && isDrifting && seen.height > 60;
    const hasLeanedEnough = seen.tilt * -Math.sign(seen.vx) > 9;
    const turn = mayLean && !hasLeanedEnough ? (seen.vx > 0 ? -1 : 1) : 0;
    return { turn, thrust: this.isBurning };
  }
}
