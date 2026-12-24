import { describe, expect, it } from 'vitest';
import { LANDING } from '../src/config/tuning';
import { liftPose } from '../src/landing/liftPose';
import { Autopilot } from '../src/logic/autopilot';
import { Bounce } from '../src/logic/bounce';
import { Descent } from '../src/logic/descent';
import {
  isUnderControl,
  judgeTouchdown,
  landingAdvice,
  landingGravity,
  landingThrust,
  speedAdvice,
  startDescent,
  startHeight,
  stepLander,
  type Lander,
} from '../src/logic/lander';
import { BURN, COAST, LANDING_TICK as TICK, still, WORLDS } from './pilots';

describe('the engine and the pull', () => {
  it.each(WORLDS)('pushes 1.8 times as hard as the pull of $name', ({ gravity }) => {
    expect(landingThrust(gravity) / landingGravity(gravity)).toBeCloseTo(1.8, 10);

    const falling = still();
    const burning = still();
    stepLander(falling, COAST, gravity, TICK);
    stepLander(burning, BURN, gravity, TICK);
    // The pull takes 1 away, the engine adds 1.8, so 0.8 is left going up.
    expect(burning.vy / -falling.vy).toBeCloseTo(0.8, 6);
  });

  it('uses the real difference in gravity between planets', () => {
    expect(landingGravity(2.2727) / landingGravity(0.5719)).toBeCloseTo(2.2727 / 0.5719, 6);
  });

  it('straightens the ship when nobody leans it', () => {
    const lander = still({ height: 5000, tilt: 30 });
    for (let t = 0; t < 3; t += TICK) stepLander(lander, COAST, 1, TICK);
    expect(Math.abs(lander.tilt)).toBeLessThan(1);
  });

  it('never lets the ship flip over', () => {
    const lander = still({ height: 9000 });
    for (let t = 0; t < 5; t += TICK) stepLander(lander, { turn: 1, thrust: false }, 1, TICK);
    expect(lander.tilt).toBeLessThanOrEqual(LANDING.mostTilt);
  });

  it('leads a ship back that drifts too far to the side', () => {
    const lander = still({ height: 90000, x: LANDING.flatHalfWidth * 0.8, vx: 120 });
    let furthest = 0;
    for (let t = 0; t < 12; t += TICK) {
      stepLander(lander, COAST, 1, TICK);
      furthest = Math.max(furthest, lander.x);
    }
    expect(furthest).toBeLessThan(LANDING.flatHalfWidth + 60);
    expect(lander.x).toBeLessThan(LANDING.flatHalfWidth);
  });
});

describe('the soft ceiling', () => {
  it.each(WORLDS)('stops a ship that only ever goes up on $name', ({ gravity, visitOrder }) => {
    const lander = startDescent({ relativeGravity: gravity, visitOrder, attempt: 0 });
    for (let t = 0; t < 120; t += TICK) stepLander(lander, BURN, gravity, TICK);
    expect(lander.height).toBeLessThan(startHeight(gravity) + 800);
    expect(lander.vy).toBeLessThan(12);
  });

  it('leaves a falling ship alone', () => {
    const above = still({ height: startHeight(1) + 500, vy: -50 });
    const below = still({ height: 500, vy: -50 });
    for (const lander of [above, below]) stepLander(lander, COAST, 1, TICK);
    expect(above.vy).toBe(below.vy);
  });
});

describe('judging a touchdown', () => {
  const { safeFallSpeed, safeDrift, safeTilt } = LANDING;

  it('accepts anything just under all three limits', () => {
    const result = judgeTouchdown(
      still({ height: 0, vy: -safeFallSpeed + 0.1, vx: safeDrift - 0.1, tilt: -safeTilt + 0.1 }),
    );
    expect(result).toMatchObject({ safe: true, faults: [] });
  });

  it.each([
    ['too-fast', { vy: -safeFallSpeed - 0.1 }],
    ['too-sideways', { vx: safeDrift + 0.1 }],
    ['too-sideways', { vx: -safeDrift - 0.1 }],
    ['too-tilted', { tilt: safeTilt + 0.1 }],
    ['too-tilted', { tilt: -safeTilt - 0.1 }],
  ] as const)('says "%s" just over that limit', (fault, state) => {
    expect(judgeTouchdown(still({ height: 0, ...state }))).toMatchObject({
      safe: false,
      faults: [fault],
    });
  });

  it('names the worst problem first', () => {
    const result = judgeTouchdown(
      still({ vy: -safeFallSpeed * 1.2, vx: safeDrift * 2, tilt: safeTilt * 1.5 }),
    );
    expect(result.faults).toEqual(['too-sideways', 'too-tilted', 'too-fast']);
  });

  it('notices a really soft landing', () => {
    expect(judgeTouchdown(still({ vy: -LANDING.softFallSpeed + 1 })).soft).toBe(true);
    expect(judgeTouchdown(still({ vy: -LANDING.softFallSpeed - 1 })).soft).toBe(false);
  });

  it('notices a landing between the lights', () => {
    expect(judgeTouchdown(still({ x: 100 })).betweenLights).toBe(true);
    expect(judgeTouchdown(still({ x: -300 })).betweenLights).toBe(false);
  });
});

describe('the speed gauge', () => {
  it('stays calm while the ship hovers, even on heavy planets', () => {
    for (const { gravity } of WORLDS) {
      expect(speedAdvice(still({ height: 40 }), gravity)).toBe('safe');
    }
  });

  it('says "too fast" with plenty of room, and "brake" when it is time', () => {
    expect(speedAdvice(still({ height: 1500, vy: -100 }), 0.8)).toBe('too-fast');
    expect(speedAdvice(still({ height: 90, vy: -100 }), 0.8)).toBe('brake');
  });

  it('only calls it safe near the ground if you could really touch down like this', () => {
    const { closeHeight, safeDrift, safeTilt } = LANDING;
    const advice = (changes: Partial<Lander>) =>
      landingAdvice(still({ vy: -20, height: closeHeight - 20, ...changes }), 1);
    expect(advice({})).toBe('safe');
    expect(advice({ vx: safeDrift + 1 })).toBe('too-sideways');
    expect(advice({ tilt: -safeTilt - 1 })).toBe('too-tilted');
    // High up there is still time, and leaning is how you steer.
    expect(advice({ tilt: 30, height: closeHeight + 20 })).toBe('safe');
    // Braking always comes first.
    expect(advice({ tilt: 30, vy: -160 })).toBe('brake');
  });

  it.each(WORLDS)('warns early enough to save the landing on $name', ({ gravity, visitOrder }) => {
    const lander = startDescent({ relativeGravity: gravity, visitOrder, attempt: 0 });
    while (speedAdvice(lander, gravity) !== 'brake') stepLander(lander, COAST, gravity, TICK);
    // A person needs a moment before the engine is on.
    for (let t = 0; t < 0.35; t += TICK) stepLander(lander, COAST, gravity, TICK);
    while (-lander.vy > LANDING.safeFallSpeed) stepLander(lander, BURN, gravity, TICK);
    expect(lander.height).toBeGreaterThan(0);
  });
});

describe('being under control', () => {
  it('means: not sliding away, and no need to brake right now', () => {
    expect(isUnderControl(still({ vy: -30 }), 1)).toBe(true);
    expect(isUnderControl(still({ vx: LANDING.safeDrift + 5 }), 1)).toBe(false);
    expect(isUnderControl(still({ height: 90, vy: -120 }), 1)).toBe(false);
  });
});

describe('a descent', () => {
  it('ends exactly the same way at 30, 60 and 144 frames per second', () => {
    const results = [30, 60, 144].map((framesPerSecond) => {
      const descent = new Descent({ relativeGravity: 0.8, visitOrder: 1, attempt: 0 });
      const autopilot = new Autopilot();
      for (let frame = 0; frame < 60 * framesPerSecond && !descent.touchdown; frame++) {
        descent.advance(1 / framesPerSecond, (lander) => autopilot.steer(lander, 0.8));
      }
      return { touchdown: descent.touchdown, lander: descent.lander };
    });
    expect(results[0]!.touchdown).not.toBeNull();
    expect(results[1]).toEqual(results[0]);
    expect(results[2]).toEqual(results[0]);
  });

  it('settles down upright and without sliding on', () => {
    const descent = new Descent({ relativeGravity: 1, visitOrder: 1, attempt: 0 });
    Object.assign(descent.lander, { height: 0, vx: 35, tilt: 14 });
    for (let t = 0; t < 2; t += 1 / 60) descent.settle(1 / 60);
    expect(Math.abs(descent.lander.tilt)).toBeLessThan(0.01);
    expect(Math.abs(descent.lander.vx)).toBeLessThan(0.01);
  });

  it('starts a retry lower, and from the other side', () => {
    const first = startDescent({ relativeGravity: 1, visitOrder: 1, attempt: 0 });
    const second = startDescent({ relativeGravity: 1, visitOrder: 1, attempt: 1 });
    expect(second.height).toBeLessThan(first.height);
    expect(Math.sign(second.x)).toBe(-Math.sign(first.x));
    // Less time to correct things, so there must also be less to correct.
    expect(Math.abs(second.x)).toBeLessThan(Math.abs(first.x));
    expect(Math.abs(second.vx)).toBeLessThan(Math.abs(first.vx));
    // Both drift toward the lights, not away from them.
    expect(Math.sign(first.vx)).toBe(-Math.sign(first.x));
    expect(Math.sign(second.vx)).toBe(-Math.sign(second.x));
  });
});

describe('a hard landing', () => {
  it.each(WORLDS)('ends with a few hops and an upright ship on $name', ({ gravity }) => {
    const bounce = new Bounce(still({ height: 0, vy: -500, vx: 70, tilt: 30 }), gravity);
    let highest = 0;
    let seconds = 0;
    while (!bounce.isResting && seconds < 60) {
      bounce.step(TICK);
      highest = Math.max(highest, bounce.height);
      seconds += TICK;
    }
    expect(bounce).toMatchObject({ isResting: true, height: 0, tilt: 0 });
    expect(highest).toBeGreaterThan(5);
    if (gravity > 0.5) expect(seconds).toBeLessThan(6);
  });
});

describe('the way back up', () => {
  const ground = { x: 80, height: 12 };
  const sky = { x: -230, height: 1100 };

  it('takes less than half a second and ends exactly where the next try begins', () => {
    expect(LANDING.retrySeconds).toBeLessThan(0.5);
    expect(liftPose(ground, sky, 0)).toMatchObject({ ...ground, isDone: false });
    expect(liftPose(ground, sky, LANDING.retrySeconds)).toMatchObject({ ...sky, isDone: true });
  });

  it('can be skipped for players who want less motion', () => {
    expect(liftPose(ground, sky, Infinity)).toMatchObject({ ...sky, isDone: true });
  });
});
