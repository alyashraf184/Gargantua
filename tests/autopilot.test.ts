import { describe, expect, it } from 'vitest';
import { LANDING } from '../src/config/tuning';
import { Autopilot } from '../src/logic/autopilot';
import { landingGravity, landingThrust, startDescent } from '../src/logic/lander';
import { COAST, land, REAL_WORLDS, SlowHuman, still, WORLDS } from './pilots';

describe('a person with slow reactions', () => {
  it.each(REAL_WORLDS)('can land on $name with a simple plan', ({ gravity, visitOrder }) => {
    for (const attempt of [0, 1, 2]) {
      for (let variation = -10; variation <= 10; variation++) {
        const lander = startDescent({ relativeGravity: gravity, visitOrder, attempt });
        lander.x += variation * 6;
        lander.vy -= variation;
        const { touchdown, seconds } = land(lander, gravity, new SlowHuman(0.25));
        expect(touchdown.faults).toEqual([]);
        expect(seconds).toBeLessThan(32);
      }
    }
  });

  it('has less time to think where gravity is stronger', () => {
    const fallTime = (gravity: number): number =>
      land(startDescent({ relativeGravity: gravity, visitOrder: 1, attempt: 0 }), gravity, {
        steer: () => COAST,
      }).seconds;
    const fromLightToHeavy = REAL_WORLDS.map(({ gravity }) => gravity).sort((a, b) => a - b);
    const times = fromLightToHeavy.map(fallTime);
    expect(times).toEqual([...times].sort((a, b) => b - a));
    expect(times[0]).toBeGreaterThan(times.at(-1)! * 1.25);
  });
});

describe('the autopilot', () => {
  it.each(WORLDS)('lands softly on $name from the usual start', ({ gravity, visitOrder }) => {
    for (const attempt of [0, 1, 2, 3]) {
      const lander = startDescent({ relativeGravity: gravity, visitOrder, attempt });
      const { touchdown, mostTilt } = land(lander, gravity, new Autopilot());
      expect(touchdown).toMatchObject({ safe: true, betweenLights: true });
      expect(touchdown.fallSpeed).toBeLessThan(LANDING.safeFallSpeed * 0.5);
      expect(mostTilt).toBeLessThan(27);
    }
  });

  it.each(WORLDS)('saves the landing on $name from hundreds of messy starts', ({ gravity }) => {
    const braking = landingThrust(gravity) - landingGravity(gravity);
    for (const x of [-420, -150, 0, 230, 420]) {
      for (const vx of [-90, -40, 0, 40, 90]) {
        for (const tilt of [-LANDING.mostTilt, 0, LANDING.mostTilt]) {
          for (const height of [500, 900, 1500, 2200]) {
            for (const rush of [0, 0.5, 1]) {
              // Up to 77% of the speed that a full burn could only just stop.
              const vy = -Math.sqrt(2 * braking * height * 0.6) * rush;
              const start = still({ x, vx, tilt, height, vy });
              const { touchdown } = land({ ...start }, gravity, new Autopilot());
              expect(touchdown.faults, JSON.stringify(start)).toEqual([]);
            }
          }
        }
      }
    }
  });

  it('makes long, calm burns instead of flickering', () => {
    const { gravity, visitOrder } = WORLDS[0]!;
    const lander = startDescent({ relativeGravity: gravity, visitOrder, attempt: 0 });
    const autopilot = new Autopilot();
    let switches = 0;
    let wasBurning = false;
    land(lander, gravity, {
      steer: (now) => {
        const controls = autopilot.steer(now, gravity);
        if (controls.thrust !== wasBurning) switches++;
        wasBurning = controls.thrust;
        return controls;
      },
    });
    expect(switches).toBeLessThan(30);
  });
});

