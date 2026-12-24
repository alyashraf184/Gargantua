import { describe, expect, it } from 'vitest';
import { ENDING, STAR_MAP, VIEW } from '../src/config/tuning';
import {
  darkRadiusAt,
  Steering,
  steerRoomAt,
  stillPictureAt,
  stillPictureSeconds,
} from '../src/logic/approach';
import { seenPlaceOf, type Point } from '../src/logic/lens';
import { DEEP_FIELD_GLSL } from '../src/space/deepFieldGlsl';

const center: Point = { x: 640, y: 360 };
const stars: Point[] = [
  { x: 575, y: 262 },
  { x: 752, y: 336 },
  { x: 641, y: 360 },
  { x: 30, y: 700 },
];
const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

/** What the star field does for one pixel: where does the light I see here come from? */
function whereLightComesFrom(pixel: Point, ringRadius: number): Point {
  const away = distance(pixel, center);
  const share = 1 - ringRadius ** 2 / away ** 2;
  return {
    x: center.x + (pixel.x - center.x) * share,
    y: center.y + (pixel.y - center.y) * share,
  };
}

describe('bending light', () => {
  it('leaves every star where it is when nothing bends the light', () => {
    for (const star of stars) {
      const seen = seenPlaceOf(star, center, 0);
      expect(distance(seen, star)).toBeCloseTo(0, 6);
    }
  });

  it('is the exact reverse of what the star field does', () => {
    for (const ringRadius of [STAR_MAP.secretRingRadius, 120, 397]) {
      for (const star of stars) {
        const seen = seenPlaceOf(star, center, ringRadius);
        const back = whereLightComesFrom(seen, ringRadius);
        expect(distance(back, star)).toBeCloseTo(0, 5);
      }
    }
  });

  it('uses the same rule as the program on the graphics card', () => {
    expect(DEEP_FIELD_GLSL).toContain('float bend = uRing * uRing / (distance * distance);');
    expect(DEEP_FIELD_GLSL).toContain('uLensCenter + outward * distance * (1.0 - bend)');
  });

  it('pushes stars outward, and the ones near the middle the most', () => {
    const near = { x: 660, y: 360 };
    const far = { x: 1140, y: 360 };
    const pushedNear = distance(seenPlaceOf(near, center, 100), near);
    const pushedFar = distance(seenPlaceOf(far, center, 100), far);
    expect(pushedNear).toBeGreaterThan(pushedFar);
    expect(pushedFar).toBeGreaterThan(0);
  });

  it('smears a star right behind the middle out onto the ring', () => {
    expect(distance(seenPlaceOf(center, center, 100), center)).toBeCloseTo(100, 6);
  });
});

describe('the last flight', () => {
  it('takes 60 to 90 seconds', () => {
    expect(ENDING.flightSeconds).toBeGreaterThanOrEqual(60);
    expect(ENDING.flightSeconds).toBeLessThanOrEqual(90);
  });

  it('starts as a small dot and ends by filling the view', () => {
    expect(darkRadiusAt(0)).toBeCloseTo(ENDING.startDarkRadius, 6);
    expect(darkRadiusAt(ENDING.flightSeconds)).toBeCloseTo(ENDING.endDarkRadius, 6);
    expect(darkRadiusAt(999)).toBeCloseTo(ENDING.endDarkRadius, 6);
    expect(ENDING.startDarkRadius * 2).toBeLessThan(VIEW.height * 0.05);
    expect(ENDING.endDarkRadius * 2).toBeGreaterThan(VIEW.height * 0.8);
  });

  it('only ever grows, and never jumps', () => {
    const frame = 1 / 60;
    for (let now = 0; now < ENDING.flightSeconds; now += frame) {
      const growth = darkRadiusAt(now + frame) / darkRadiusAt(now);
      expect(growth).toBeGreaterThanOrEqual(1);
      expect(growth).toBeLessThan(1.0025);
    }
  });
});

describe('steering in the last flight', () => {
  const frame = 1 / 60;
  const wishes: Point[] = [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((y) => ({ x, y })));

  it('can never leave its limits, whatever you press', () => {
    for (const wish of wishes) {
      const steering = new Steering();
      for (let now = 0; now < ENDING.flightSeconds; now += frame) {
        steering.update(wish, steerRoomAt(now), frame);
        expect(Math.abs(steering.offset.x)).toBeLessThanOrEqual(ENDING.steerRoomX);
        expect(Math.abs(steering.offset.y)).toBeLessThanOrEqual(ENDING.steerRoomY);
      }
    }
  });

  it('does move when you press something', () => {
    const steering = new Steering();
    for (let now = 0; now < 4; now += frame) steering.update({ x: 1, y: -1 }, 1, frame);
    expect(steering.offset.x).toBeGreaterThan(ENDING.steerRoomX * 0.9);
    expect(steering.offset.y).toBeLessThan(-ENDING.steerRoomY * 0.9);
  });

  it('always ends in the middle, even if you never let go of the keys', () => {
    for (const wish of wishes) {
      const steering = new Steering();
      for (let now = 0; now < ENDING.flightSeconds; now += frame) {
        steering.update(wish, steerRoomAt(now), frame);
      }
      expect(Math.hypot(steering.offset.x, steering.offset.y)).toBeLessThan(1);
    }
  });

  it('feels the same on slow and fast screens', () => {
    const after = (framesPerSecond: number): number => {
      const steering = new Steering();
      for (let count = 0; count < framesPerSecond; count++) {
        steering.update({ x: 1, y: 0 }, 1, 1 / framesPerSecond);
      }
      return steering.offset.x;
    };
    expect(Math.abs(after(30) - after(144))).toBeLessThan(ENDING.steerRoomX * 0.01);
  });
});

describe('the last flight with reduced motion', () => {
  it('shows every still picture in order, long enough to enjoy it', () => {
    const seen: number[] = [];
    for (let now = 0; now < ENDING.flightSeconds; now += 0.1) {
      const index = stillPictureAt(now);
      if (seen.at(-1) !== index) seen.push(index);
    }
    expect(seen).toEqual(Array.from({ length: ENDING.stillPictures }, (_, index) => index));
    expect(ENDING.flightSeconds / ENDING.stillPictures).toBeGreaterThan(ENDING.stillFadeSeconds * 2);
  });

  it('comes closer with every picture and ends in the same place', () => {
    const radii = Array.from({ length: ENDING.stillPictures }, (_, index) =>
      darkRadiusAt(stillPictureSeconds(index)),
    );
    expect([...radii].sort((a, b) => a - b)).toEqual(radii);
    expect(radii.at(-1)).toBeCloseTo(ENDING.endDarkRadius, 6);
  });
});
