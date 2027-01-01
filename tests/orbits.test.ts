import { describe, expect, it } from 'vitest';
import { noteOfYear } from '../src/audio/effectRecipes';
import { frequencyOf } from '../src/audio/noteMath';
import { PLANETS, SYSTEMS } from '../src/data/planets';
import { turnedAfter, yearAt } from '../src/logic/orbits';
import { layoutSystem } from '../src/logic/starMapLayout';

describe('the years of the planets', () => {
  it('follow the rule of Kepler, so one measured year is enough to know the others', () => {
    for (const { id } of SYSTEMS) {
      const [first, ...others] = PLANETS.filter(({ system }) => system === id);
      const known = { orbitAu: first.orbitAu.value, yearDays: first.yearDays.value };
      for (const planet of others) {
        const share = yearAt(planet.orbitAu.value, known) / planet.yearDays.value;
        expect(share, planet.name).toBeGreaterThan(0.98);
        expect(share, planet.name).toBeLessThan(1.02);
      }
    }
  });

  it('give every neighbor on the map a speed, and the outer ones are slower', () => {
    for (const system of SYSTEMS) {
      const { planets, dots } = layoutSystem(system, PLANETS);
      const all = [...planets, ...dots].sort((a, b) => a.orbit - b.orbit);
      for (const [i, spot] of all.entries()) {
        expect(spot.yearDays, spot.name).toBeGreaterThan(0);
        expect(Number.isFinite(spot.yearDays), spot.name).toBe(true);
        if (i > 0) expect(spot.yearDays, spot.name).toBeGreaterThan(all[i - 1].yearDays);
      }
    }
  });

  it('bring a planet back to where it was after exactly one year', () => {
    expect(turnedAfter(0, 6.1)).toBe(0);
    expect(turnedAfter(6.1 * 1.6 * 0.5, 6.1)).toBeCloseTo(Math.PI, 5);
    expect(turnedAfter(6.1 * 1.6 * 3.25, 6.1)).toBeCloseTo(Math.PI / 2, 5);
  });
});

describe('the notes of the planets', () => {
  const noteOf = (id: string): number => noteOfYear(PLANETS.find((planet) => planet.id === id)!.yearDays.value);

  it('are an open chord for TRAPPIST-1, because its planets really are in tune', () => {
    const chord = ['trappist-1h', 'trappist-1g', 'trappist-1f', 'trappist-1e', 'trappist-1b'].map(noteOf);
    expect(chord.map(Math.round)).toEqual((['D3', 'A3', 'D4', 'A4', 'A6'] as const).map((note) => Math.round(frequencyOf(note))));
  });

  it('are higher for a shorter year, and never so high that they hurt', () => {
    const byYear = [...PLANETS].sort((a, b) => b.yearDays.value - a.yearDays.value).map(({ yearDays }) => noteOfYear(yearDays.value));
    for (let i = 1; i < byYear.length; i++) expect(byYear[i]).toBeGreaterThan(byYear[i - 1]);
    expect(Math.max(...byYear)).toBeLessThan(2100);
    expect(Math.min(...byYear)).toBeGreaterThan(100);
  });
});
