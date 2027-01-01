import { describe, expect, it } from 'vitest';
import { VIEW } from '../src/config/tuning';
import { bendAt, lightAt, passingSuns, PASS_TIMES, planetAt, shakeAt, shipAt, WARP, warpDepth, warpSpeed, type WarpEnd } from '../src/logic/warp';

const ENDS: readonly WarpEnd[] = ['planet', 'outskirts'];
/** Every moment of a flight, 60 times per second. */
const momentsOf = (end: WarpEnd): number[] => Array.from({ length: Math.ceil(WARP.seconds[end] * 60) }, (_, i) => i / 60);

describe('the flight at warp speed', () => {
  it('begins in peace, is really fast, and ends in peace', () => {
    expect(warpSpeed(0)).toBe(0);
    expect(warpSpeed(WARP.jump)).toBeLessThan(0.02);
    expect(warpSpeed(WARP.exit - 0.5)).toBeGreaterThan(0.95);
    expect(warpSpeed(WARP.exit + 0.6)).toBeLessThan(0.02);
  });

  it('only ever goes forward', () => {
    const way = momentsOf('planet').map(warpDepth);
    way.slice(1).forEach((depth, i) => expect(depth).toBeGreaterThanOrEqual(way[i]));
    expect(way.at(-1)).toBeGreaterThan(100);
  });

  it('is short enough for somebody who flies often', () => {
    for (const end of ENDS) {
      expect(WARP.seconds[end]).toBeGreaterThan(WARP.exit + 1.5);
      expect(WARP.seconds[end]).toBeLessThan(10);
    }
    expect(WARP.shortFrom).toBeLessThan(WARP.exit);
  });

  it.each(ENDS)('lets the planet grow until the end, and never shrink (%s)', (end) => {
    const shots = momentsOf(end).map((age) => planetAt(age, end));
    shots.slice(1).forEach(({ radius }, i) => expect(radius).toBeGreaterThanOrEqual(shots[i].radius - 0.001));
    expect(planetAt(WARP.exit - 0.3, end).light).toBe(0);
    expect(shots.at(-1)?.light).toBe(1);
  });

  it('ends right in front of the planet, or so far out that there is room for rocks', () => {
    expect(planetAt(WARP.seconds.planet, 'planet').radius).toBeGreaterThan(300);
    expect(planetAt(WARP.seconds.outskirts, 'outskirts').radius).toBeLessThan(60);
  });

  it.each(ENDS)('keeps the ship in the picture, and moves it smoothly after the jump (%s)', (end) => {
    const ages = momentsOf(end);
    for (const age of ages) {
      const { x, y, radius } = shipAt(age, end);
      expect(x).toBeGreaterThan(60);
      expect(x).toBeLessThan(VIEW.width - 60);
      expect(y).toBeGreaterThan(60);
      expect(y).toBeLessThan(VIEW.height - 60);
      expect(radius).toBeGreaterThan(0);
      if (age < WARP.jump + 0.7) continue;
      const before = shipAt(age - 1 / 60, end);
      expect(Math.hypot(x - before.x, y - before.y)).toBeLessThan(16);
    }
  });

  it('does not let the ship hide the planet in the moment when it appears', () => {
    const age = WARP.exit + 0.5;
    const [ship, planet] = [shipAt(age, 'planet'), planetAt(age, 'planet')];
    expect(ship.y - ship.radius).toBeGreaterThan(planet.y);
  });

  it('flashes only twice, softly, and never like a flickering lamp', () => {
    const flashes = momentsOf('planet').map((age) => lightAt(age).flash);
    const rises = flashes.filter((flash, i) => flash > 0.4 && (flashes[i - 1] ?? 0) <= 0.4);
    expect(rises).toHaveLength(2);
    expect(Math.max(...flashes)).toBeLessThanOrEqual(0.9);
  });

  it('lets the bubble burst, and the shaking end, as soon as it is over', () => {
    expect(lightAt(WARP.exit + 0.5).bubble).toBe(0);
    expect(shakeAt(WARP.exit + 2)).toBeLessThan(0.3);
    expect(Math.hypot(bendAt(WARP.exit).x, bendAt(WARP.exit).y)).toBe(0);
    expect(Math.abs(bendAt(WARP.exit - 1.6).x) + Math.abs(bendAt(WARP.exit - 2.4).x)).toBeGreaterThan(20);
  });

  it('meets every sun on the way right when you hear it', () => {
    PASS_TIMES.forEach((at, i) => {
      const [early, late] = [at - 0.5, at - 0.1].map((age) => passingSuns(age, 'planet')[i]);
      expect(late.radius).toBeGreaterThan(early.radius * 2);
      expect(passingSuns(at + 0.1, 'planet')[i].light).toBe(0);
    });
  });
});
