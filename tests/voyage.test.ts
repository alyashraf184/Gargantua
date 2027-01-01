import { describe, expect, it } from 'vitest';
import { VIEW } from '../src/config/tuning';
import { DARK_AT, LIGHTS_AT, OPENING_SECONDS, RUSH_FROM, RUSH_TO, TITLE_AT } from '../src/logic/opening';
import { ribbonThrough } from '../src/logic/ribbon';
import { LIGHT_PLACES } from '../src/logic/spiral';
import { cameraAt, hiddenFrom, LENS, seenFrom, stepsBack, stillDark, sunAt, threadAt, WORLDS, type Place } from '../src/logic/voyage';
import { MESSAGES } from '../src/data/story';

const AHEAD = { right: 0, down: 0 };
const away = (a: Place, b: Place): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const FRAME = 1 / 60;

describe('the camera of the opening', () => {
  it('has one planet for every message', () => {
    expect(WORLDS).toHaveLength(MESSAGES.length);
  });

  it('never flies through a planet', () => {
    for (let age = 0; age < OPENING_SECONDS; age += FRAME) {
      const camera = cameraAt(age);
      WORLDS.forEach((world, index) => {
        expect(away(camera, world) / world.radius, `planet ${index} after ${age.toFixed(2)} seconds`).toBeGreaterThan(1.15);
      });
    }
  });

  it('never jumps, however far it has to go', () => {
    let before = cameraAt(0);
    for (let age = FRAME; age < OPENING_SECONDS; age += FRAME) {
      const now = cameraAt(age);
      expect(Math.abs(stepsBack(now) - stepsBack(before)), `after ${age.toFixed(2)} seconds`).toBeLessThan(0.16);
      before = now;
    }
  });

  it('shows every planet big and close before it becomes a light', () => {
    LIGHTS_AT.forEach((at, index) => {
      const world = WORLDS[index]!;
      const seen = seenFrom(cameraAt(at), AHEAD, world);
      expect(seen, `planet ${index}`).toBeDefined();
      expect(world.radius * seen!.scale, `planet ${index}`).toBeGreaterThan(90);
    });
  });

  it('gives you time to look at every planet', () => {
    WORLDS.slice(1, -1).forEach((world, index) => {
      let seconds = 0;
      for (let age = 0; age < RUSH_FROM; age += FRAME) {
        const seen = seenFrom(cameraAt(age), AHEAD, world);
        const radius = seen ? world.radius * seen.scale : 0;
        const isInside = seen && seen.x > -radius && seen.x < VIEW.width + radius && seen.y > -radius && seen.y < VIEW.height + radius;
        if (isInside && radius > 32) seconds += FRAME;
      }
      expect(seconds, `planet ${index + 1}`).toBeGreaterThan(0.6);
    });
  });

  it('ends its way back where the nine lights are a spiral', () => {
    const camera = cameraAt(LIGHTS_AT.at(-1)! + 2.7);
    const places = WORLDS.map((world) => seenFrom(camera, AHEAD, world)!);
    const [first, last] = [places[0]!, places.at(-1)!];
    const scale = (first.x - last.x) / (LIGHT_PLACES[0]!.x - LIGHT_PLACES.at(-1)!.x);
    places.forEach(({ x, y }, index) => {
      expect(x - first.x).toBeCloseTo((LIGHT_PLACES[index]!.x - LIGHT_PLACES[0]!.x) * scale, -0.5);
      expect(y - first.y).toBeCloseTo((LIGHT_PLACES[index]!.y - LIGHT_PLACES[0]!.y) * scale, -0.5);
      // Below them, there has to be room for the words.
      expect(Math.min(x, VIEW.width - x, y)).toBeGreaterThan(60);
      expect(y).toBeLessThan(VIEW.height - 170);
    });
  });

  it('is above the night side of the first planet when the sun rises', () => {
    expect(stepsBack(cameraAt(RUSH_TO))).toBeCloseTo(stepsBack(cameraAt(OPENING_SECONDS)), 5);
    const camera = cameraAt(TITLE_AT);
    const lamp = seenFrom(camera, AHEAD, WORLDS[0]!.lamp)!;
    expect(lamp.x).toBeGreaterThan(200);
    expect(lamp.x).toBeLessThan(VIEW.width - 200);
    expect(lamp.y).toBeLessThan(VIEW.height - 20);
    const heights = [TITLE_AT, TITLE_AT + 1, TITLE_AT + 3].map((age) => seenFrom(camera, AHEAD, sunAt(age))!.y);
    expect(heights[1]).toBeLessThan(heights[0]!);
    expect(heights[2]).toBeLessThan(heights[1]!);
  });

  it('only cuts in the dark for somebody who wants less motion', () => {
    let before = cameraAt(0, true);
    for (let age = FRAME; age < OPENING_SECONDS; age += FRAME) {
      const now = cameraAt(age, true);
      if (away(now, before) > 0) expect(stillDark(age), `after ${age.toFixed(2)} seconds`).toBeGreaterThan(0.9);
      before = now;
    }
  });
});

describe('the thread of light', () => {
  it('grows from light to light, and never jumps', () => {
    let before = threadAt(0);
    for (let age = FRAME; age < OPENING_SECONDS; age += FRAME) {
      const now = threadAt(age);
      expect(Math.abs(now - before), `after ${age.toFixed(2)} seconds`).toBeLessThan(0.09);
      before = now;
    }
    LIGHTS_AT.forEach((at, index) => {
      expect(threadAt(at + 0.3)).toBeGreaterThanOrEqual(index);
      expect(threadAt(at - 0.1)).toBeLessThanOrEqual(index);
    });
    expect(threadAt(DARK_AT + 0.5)).toBe(0);
  });

  it('is one ribbon without gaps', () => {
    const row = ribbonThrough([0, 1, 2, 3].map((i) => ({ x: i * 10, y: i % 2 ? 4 : 0, light: 1 })));
    expect(row).toHaveLength(4);
    for (const { acrossX, acrossY } of row) {
      const wide = Math.hypot(acrossX, acrossY);
      expect(wide).toBeGreaterThanOrEqual(0.99);
      expect(wide).toBeLessThan(1.7);
      // Always to the same side, or the ribbon would be twisted.
      expect(acrossY).toBeGreaterThan(0);
    }
  });

  it('does not stumble over two points in the same place', () => {
    const row = ribbonThrough([{ x: 0, y: 0, light: 1 }, { x: 0, y: 0, light: 1 }, { x: 5, y: 0, light: 1 }]);
    expect(row).toHaveLength(2);
    for (const { acrossX, acrossY } of row) expect(Number.isFinite(acrossX + acrossY)).toBe(true);
  });
});

describe('what the camera sees', () => {
  const origin = { x: 0, y: 0, z: 0 };

  it('makes things smaller that are farther away', () => {
    expect(seenFrom(origin, AHEAD, { x: 1, y: 0, z: 10 })).toMatchObject({ x: VIEW.width / 2 + LENS / 10, y: VIEW.height / 2 });
    expect(seenFrom(origin, AHEAD, { x: 1, y: 0, z: 20 })!.scale).toBe(LENS / 20);
    expect(seenFrom(origin, AHEAD, { x: 0, y: 0, z: -1 })).toBeUndefined();
  });

  it('moves everything to the left when you look to the right', () => {
    expect(seenFrom(origin, { right: 0.1, down: 0 }, { x: 0, y: 0, z: 10 })!.x).toBeLessThan(VIEW.width / 2);
  });

  it('hides what is behind a planet, and nothing in front of it', () => {
    const camera = cameraAt(RUSH_FROM - 20);
    const isHidden = hiddenFrom(camera, AHEAD);
    WORLDS.forEach((world) => {
      const seen = seenFrom(camera, AHEAD, world);
      if (!seen || world.radius * seen.scale < 10) return;
      expect(isHidden(seen, world.z + world.radius * 50)).toBe(1);
      expect(isHidden(seen, world.z - world.radius * 1.2)).toBe(0);
    });
  });
});
