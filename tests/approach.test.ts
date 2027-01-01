import { describe, expect, it } from 'vitest';
import { FLIGHT, FLIGHT_MOMENTS } from '../src/config/flightTuning';
import { VIEW } from '../src/config/tuning';
import { approachAt, GLIDES_ON, orbitAt } from '../src/logic/flight/approach';

const LENGTH = 14_000;
const END = LENGTH + GLIDES_ON;

describe('the planet ahead', () => {
  it('is a dot at the beginning, and huge at the end', () => {
    expect(approachAt(0, LENGTH).planet.radius).toBeLessThan(8);
    expect(approachAt(END, LENGTH).planet.radius).toBeGreaterThan(300);
  });

  it('gets bigger faster and faster, and never jumps', () => {
    let before = approachAt(0, LENGTH);
    let growth = 0;
    for (let distance = 20; distance <= END; distance += 20) {
      const now = approachAt(distance, LENGTH);
      const more = now.planet.radius - before.planet.radius;
      expect(more).toBeGreaterThanOrEqual(growth - 0.0001);
      expect(more).toBeLessThan(40);
      expect(Math.hypot(now.planet.x - before.planet.x, now.planet.y - before.planet.y)).toBeLessThan(26);
      [before, growth] = [now, more];
    }
  });

  it('leaves the last rocks alone: it is still small while somebody has to steer', () => {
    expect(approachAt(LENGTH - 900, LENGTH).planet.radius).toBeLessThan(45);
  });

  it('has its star right at its edge in the end, so that the light breaks over it', () => {
    const { planet, star } = approachAt(END, LENGTH);
    const gap = Math.hypot(star.x - planet.x, star.y - planet.y) - planet.radius;
    expect(Math.abs(gap)).toBeLessThan(50);
  });

  it('stays where it is when nothing moves any more', () => {
    expect(approachAt(END + 500, LENGTH)).toEqual(approachAt(END, LENGTH));
  });
});

describe('the way into the orbit', () => {
  const { room } = FLIGHT;
  const STARTS = [room.left, FLIGHT.startX, room.right].flatMap((x) => [room.top, 360, room.bottom].map((y) => ({ x: Math.min(x, 660), y })));

  it.each(STARTS)('begins at the ship ($x, $y), stays in the picture, and ends in front of the planet', (from) => {
    expect(orbitAt(from, 0)).toMatchObject({ ...from, size: 1 });
    let before = orbitAt(from, 0);
    for (let t = 1 / 60; t < FLIGHT_MOMENTS.arrivalSeconds; t += 1 / 60) {
      const now = orbitAt(from, t);
      expect(now.x).toBeGreaterThan(40);
      expect(now.x).toBeLessThan(VIEW.width);
      expect(now.y).toBeGreaterThan(80);
      expect(now.y).toBeLessThan(690);
      expect(Math.hypot(now.x - before.x, now.y - before.y)).toBeLessThan(20);
      expect(now.size).toBeLessThanOrEqual(before.size);
      before = now;
    }
    const { planet } = approachAt(END, LENGTH);
    expect(Math.hypot(before.x - planet.x, before.y - planet.y)).toBeLessThan(planet.radius * 0.5);
  });
});
