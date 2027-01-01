import { describe, expect, it } from 'vitest';
import { adventureOf } from '../src/data/adventures';
import { PLANETS } from '../src/data/planets';
import { buildTerrain } from '../src/logic/adventure/adventureRun';
import { Flock, Runner, Shadow } from '../src/logic/life/critters';
import { openGround } from '../src/logic/life/openGround';

/** Every planet, once with its adventure and once as in calm mode. */
const LANDS = PLANETS.flatMap((planet) =>
  [adventureOf(planet.id), undefined].map((adventure) => ({
    name: `${planet.name}${adventure ? '' : ', calm'}`,
    planet,
    terrain: buildTerrain(planet.layout, adventure),
  })),
);

describe.each(LANDS)('the open ground of $name', ({ planet, terrain }) => {
  const dry = openGround(planet, terrain);
  const wet = openGround(planet, terrain, [], true);
  const open = Array.from({ length: Math.floor(terrain.width / 10) }, (_, i) => i * 10).filter((x) => dry.isOpen(x));

  it('is dry, away from lava, and never where something important stands', () => {
    for (const x of open) {
      const y = terrain.groundY(x);
      if (terrain.sea !== undefined) expect(y, `at ${x}`).toBeLessThan(terrain.sea);
      expect(planet.layout.pools.some(({ from, to }) => x >= from && x <= to), `at ${x}`).toBe(false);
      expect(Math.abs(x - planet.layout.shipX), `at ${x}`).toBeGreaterThan(60);
      for (const target of planet.targets) expect(Math.abs(x - target.x), `${target.title} at ${x}`).toBeGreaterThan(40);
    }
  });

  it('is never dry and wet at the same time', () => {
    for (let x = 0; x < terrain.width; x += 25) expect(dry.isOpen(x) && wet.isOpen(x), `at ${x}`).toBe(false);
  });

  it('has room for animals', () => {
    // In a sky without ground, and on the little islands of an ocean, there is less of it.
    const least = terrain.sky || terrain.sea !== undefined ? 0.02 : 0.2;
    expect(open.length / (terrain.width / 10)).toBeGreaterThan(least);
  });

  it('keeps every animal on it, whatever scares it', () => {
    let seed = 11;
    const chance = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (const x of open.filter((_, i) => i % 37 === 0)) {
      const animals = [new Runner(x, dry, chance), new Shadow(x, dry, chance)];
      const flock = new Flock(x, 5, dry, chance);
      for (const { seat } of flock.birds) expect(dry.isOpen(seat.x)).toBe(true);
      for (let step = 0; step < 900; step++) {
        const visitor = { x: x + 200 * Math.sin(step / 50), y: terrain.groundY(x), vx: 120, facing: step % 200 < 100 ? 1 : -1 } as const;
        for (const animal of animals) animal.step(1 / 60, visitor, step % 300 === 0 ? { ...visitor, reach: 300 } : undefined);
        const [runner, shadow] = animals as [Runner, Shadow];
        expect(dry.isOpen(runner.x) || runner.x === x).toBe(true);
        if (shadow.mood !== 'hopping') expect(dry.isOpen(shadow.x)).toBe(true);
      }
    }
  });
});
