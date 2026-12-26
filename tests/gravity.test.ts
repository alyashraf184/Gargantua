import { describe, expect, it } from 'vitest';
import { MOVE } from '../src/config/tuning';
import { planetById, PLANETS } from '../src/data/planets';
import { jumpHeight } from '../src/logic/gravity';
import { createWalker, stepWalker } from '../src/logic/walker';
import { bodyFor, gravityOf, terrainFor, TICK } from './helpers';

const EXPECTED = [
  { id: 'trappist-1e', gravity: 0.82, jump: 157 },
  { id: 'trappist-1h', gravity: 0.57, jump: 224 },
  { id: '55-cancri-e', gravity: 2.27, jump: 56 },
];

describe.each(EXPECTED)('$id', ({ id, gravity, jump }) => {
  const planet = planetById(id);

  it(`pulls with ${gravity} g, calculated from mass and radius`, () => {
    expect(gravityOf(planet)).toBeCloseTo(gravity, 2);
  });

  it(`gives a jump of about ${jump} px on paper`, () => {
    expect(jumpHeight(gravityOf(planet))).toBeCloseTo(jump, -0.5);
  });

  it('jumps that high in the real movement code too', () => {
    const terrain = terrainFor(planet);
    const walker = createWalker(terrain, planet.layout.shipX);
    const startY = walker.y;
    let highest = startY;
    stepWalker(walker, { direction: 0, jump: true, holdsJump: true }, bodyFor(planet), terrain, TICK);
    while (walker.standingOn === null) {
      highest = Math.min(highest, walker.y);
      stepWalker(walker, { direction: 0, jump: false, holdsJump: true }, bodyFor(planet), terrain, TICK);
    }
    expect(startY - highest).toBeGreaterThan(jump - 1);
    expect(startY - highest).toBeLessThan(jump + 1);
    expect(walker.y).toBe(startY);
  });
});

/** In a sky without ground, nobody comes down again. There you fly instead of jumping. */
const WITH_GROUND = PLANETS.filter(({ layout }) => !layout.sky);

describe('jumping', () => {
  /** How high a jump gets when the key is held for a number of ticks. */
  const heightOf = (planet: (typeof PLANETS)[number], heldTicks: number): number => {
    const terrain = terrainFor(planet);
    const walker = createWalker(terrain, planet.layout.shipX);
    const startY = walker.y;
    let highest = startY;
    let tick = 0;
    do {
      const input = { direction: 0, jump: tick === 0, holdsJump: tick < heldTicks } as const;
      stepWalker(walker, input, bodyFor(planet), terrain, TICK);
      highest = Math.min(highest, walker.y);
      tick++;
    } while (walker.standingOn === null);
    return startY - highest;
  };

  it('gets lower when the key is let go early, but never tiny', () => {
    for (const planet of WITH_GROUND) {
      const full = heightOf(planet, 1000);
      const tap = heightOf(planet, 6);
      expect(tap).toBeLessThanOrEqual(full);
      // On the heavy planet even the full jump is lower than the shortest one elsewhere.
      expect(tap).toBeGreaterThan(Math.min(full - 0.01, MOVE.shortestJump));
    }
  });

  it('leaves clearly different jumps to choose from on the light planets', () => {
    for (const planet of WITH_GROUND.filter((it) => it.id.startsWith('trappist'))) {
      expect(heightOf(planet, 6)).toBeLessThan(heightOf(planet, 1000) * 0.75);
    }
  });

  it('uses the same takeoff speed on every planet', () => {
    for (const planet of WITH_GROUND) {
      const terrain = terrainFor(planet);
      const walker = createWalker(terrain, planet.layout.shipX);
      const body = bodyFor(planet);
      stepWalker(walker, { direction: 0, jump: true, holdsJump: true }, body, terrain, TICK);
      expect(walker.vy - body.gravity * TICK).toBeCloseTo(-MOVE.takeoffSpeed, 6);
    }
  });
});
