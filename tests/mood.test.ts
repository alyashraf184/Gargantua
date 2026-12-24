import { describe, expect, it } from 'vitest';
import { PLANETS } from '../src/data/planets';
import { moodOf } from '../src/logic/mood';
import { stoneId } from '../src/logic/stones';

describe.each(PLANETS)('what the music knows about $name', (planet) => {
  const scans = planet.targets.map(({ id }) => id);
  const stones = planet.layout.stones.map((_, index) => stoneId(planet, index));

  it('is nothing at first and everything at the end', () => {
    expect(moodOf(planet, new Set(), new Set())).toMatchObject({ discoveries: 0, stones: 0 });
    expect(moodOf(planet, new Set(scans), new Set(stones))).toMatchObject({ discoveries: 1, stones: 1 });
  });

  it('grows with every discovery', () => {
    const steps = scans.map((_, index) => moodOf(planet, new Set(scans.slice(0, index + 1)), new Set()).discoveries);
    expect(steps).toEqual([0.2, 0.4, 0.6, 0.8, 1]);
  });

  it('does not count what was found somewhere else', () => {
    const others = PLANETS.filter(({ id }) => id !== planet.id);
    const elsewhere = new Set(others.flatMap(({ targets }) => targets.map(({ id }) => id)));
    expect(moodOf(planet, elsewhere, new Set()).discoveries).toBe(0);
  });
});
