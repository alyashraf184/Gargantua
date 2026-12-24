import { describe, expect, it } from 'vitest';
import { clamp01, ramp } from '../src/logic/ease';
import { FixedClock } from '../src/logic/fixedClock';

const TICKS = 120;

/** Runs a clock for some time on a screen with this many frames per second. */
function ticksAfter(seconds: number, framesPerSecond: number): number {
  const clock = new FixedClock(TICKS);
  let ticks = 0;
  for (let i = 0; i < seconds * framesPerSecond; i++) ticks += clock.advance(1 / framesPerSecond);
  return ticks;
}

describe('the clock of the game', () => {
  it.each([20, 30, 60, 144, 240])('runs equally fast at %i frames per second', (framesPerSecond) => {
    // One tick may still be waiting for the next frame.
    expect(Math.abs(ticksAfter(10, framesPerSecond) - 10 * TICKS)).toBeLessThanOrEqual(1);
  });

  it('does not race to catch up after a long break', () => {
    expect(new FixedClock(TICKS).advance(3600)).toBeLessThanOrEqual(TICKS / 10);
  });

  it('knows how far it is on the way to the next tick', () => {
    const clock = new FixedClock(TICKS);
    clock.advance(1.5 / TICKS);
    expect(clock.blend).toBeCloseTo(0.5);
  });
});

describe('soft changes', () => {
  it('start at 0, end at 1 and never leave that range', () => {
    expect([ramp(-5, 0, 2), ramp(0, 0, 2), ramp(1, 0, 2), ramp(2, 0, 2), ramp(9, 0, 2)]).toEqual([0, 0, 0.5, 1, 1]);
    expect([clamp01(-1), clamp01(0.3), clamp01(7)]).toEqual([0, 0.3, 1]);
  });
});
