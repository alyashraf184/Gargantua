import { describe, expect, it } from 'vitest';
import { TEA } from '../src/config/tuning';
import { adventureOf } from '../src/data/adventures';
import { CAMPS, campOf, FIRST_TEA, keepsakeId, keepsakesIn, teaId } from '../src/data/camps';
import { PLANETS, planetById } from '../src/data/planets';
import { MESSAGES, messageOf } from '../src/data/story';
import { AdventureRun, buildTerrain } from '../src/logic/adventure/adventureRun';
import { spotsOf } from '../src/logic/adventure/check';
import { placeAt } from '../src/logic/comfort';
import { openGround } from '../src/logic/life/openGround';
import { findNearby } from '../src/logic/nearby';
import { Terrain } from '../src/logic/terrain';
import { createWalker } from '../src/logic/walker';
import { bodyFor, TICK } from './helpers';

const half = TEA.width / 2;
const camps = CAMPS.map((camp) => {
  const planet = planetById(camp.planetId);
  return { ...camp, name: planet.name, planet, adventure: adventureOf(camp.planetId)!, terrain: new Terrain(planet.layout) };
});

describe('the camps of Lima', () => {
  it('are on every planet, in the order of her journey', () => {
    expect(CAMPS.map(({ planetId }) => planetId)).toEqual(MESSAGES.map(({ planetId }) => planetId));
    for (const { id } of PLANETS) expect(campOf(id)?.planetId).toBe(id);
    expect(campOf('earth')).toBeUndefined();
  });

  it.each(camps)('lie flat and have room on $name', ({ x, planet, adventure, terrain }) => {
    const ground = terrain.groundY(x);
    for (let dx = -half; dx <= half; dx += 4) expect(Math.abs(terrain.groundY(x + dx) - ground), `at ${x + dx}`).toBeLessThanOrEqual(7);
    const { shipX, stones, pools } = planet.layout;
    // The feet of the ship reach about 55 pixels to both sides.
    expect(Math.abs(shipX - x)).toBeGreaterThanOrEqual(half + 55);
    for (const stone of stones) expect(Math.abs(stone.x - x)).toBeGreaterThanOrEqual(half + stone.width / 2 - 2);
    for (const pool of pools) expect(pool.to < x - half || pool.from > x + half).toBe(true);
    for (const target of planet.targets) {
      if (target.y === undefined) expect(Math.abs(target.x - x), target.title).toBeGreaterThan(half + 40);
    }
    const spots = adventure.mission.steps.flatMap((step) => spotsOf(step));
    for (const spot of spots) if (spot.y === undefined) expect(Math.abs(spot.x - x)).toBeGreaterThan(half + 20);
  });

  it.each(camps)('are a good place to rest on $name', ({ x, planet, adventure, terrain }) => {
    // Nobody freezes, and nobody has to sit in the sun.
    expect(placeAt(planet.layout, x - TEA.seat, terrain.groundY(x))).toBe('safe');
    for (const creature of adventure.creatures) {
      if ('roams' in creature) expect(creature.roams.to < x - half || creature.roams.from > x + half, creature.kind).toBe(true);
    }
    const { guardian } = adventure;
    if (guardian) expect(guardian.arena.to < x - half || guardian.arena.from > x + half).toBe(true);
    // No grass on the rug, and nobody lives below the table.
    const { isOpen } = openGround(planet, terrain);
    for (let dx = -half; dx <= half; dx += 10) expect(isOpen(x + dx)).toBe(false);
  });

  it.each(camps)('can be reached with the key on $name', ({ x, planet, terrain }) => {
    expect(findNearby(planet, terrain, x, terrain.groundY(x))).toMatchObject({ kind: 'camp' });
  });

  it.each(camps)('are left alone by everybody who hunts on $name', ({ x, planet, adventure }) => {
    const terrain = buildTerrain(planet.layout, adventure);
    const run = new AdventureRun(adventure, planet.layout, terrain, { campX: x, random: () => 0.5 });
    const body = bodyFor(planet);
    const walker = createWalker(terrain, x);
    // Nothing that comes from the sky counts here. That is what the roof is for, or the tea itself.
    run.isLimaTalking = true;
    for (let time = 0; time < 40; time += TICK) {
      run.tick(walker, { direction: 0, jump: false, holdsJump: false, dives: false, isHonest: false, pulse: false }, body, TICK);
    }
    expect(run.vitals.hearts).toBe(run.vitals.mostHearts);
  });
});

describe('what Lima forgot', () => {
  const keepsakes = CAMPS.map(({ keepsake }) => keepsake);

  it('is something else on every planet', () => {
    expect(new Set(keepsakes.map(({ id }) => id)).size).toBe(CAMPS.length);
    expect(new Set(keepsakes.map(({ name }) => name)).size).toBe(CAMPS.length);
  });

  it('comes with a short thought that never gives the end away', () => {
    for (const thought of [FIRST_TEA, ...keepsakes.map((it) => it.thought)]) {
      expect(thought.length, thought).toBeLessThan(58);
      expect(thought, thought).toMatch(/[.!?]$/);
      expect(thought, thought).not.toMatch(/black hole|gargantua|time runs/i);
    }
  });

  it('belongs to the stories that she tells', () => {
    const told = (planetId: string): string => messageOf(planetId).said.join(' ');
    expect(told('trappist-1h')).toContain('my lunch');
    expect(campOf('trappist-1h')?.keepsake.id).toBe('lunch-box');
    expect(told('trappist-1g')).toMatch(/hat.*TRAPPIST-1 f/);
    expect(campOf('trappist-1f')?.keepsake.id).toBe('hat');
    expect(told('trappist-1b')).toContain('giants');
    expect(campOf('trappist-1b')?.keepsake.id).toBe('drawing');
    expect(told('hd-189733-b')).toContain('tea');
    expect(campOf('hd-189733-b')?.keepsake.id).toBe('tea');
  });

  it('is remembered by name in the saved game, in the order of her journey', () => {
    expect(keepsakesIn(new Set())).toEqual([]);
    const steps = new Set([keepsakeId('hd-189733-b'), teaId('trappist-1h'), keepsakeId('trappist-1e')]);
    expect(keepsakesIn(steps).map(({ id }) => id)).toEqual(['sunglasses', 'tea']);
  });
});
