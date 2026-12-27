import { describe, expect, it } from 'vitest';
import { PLANETS } from '../src/data/planets';
import {
  countAllFound,
  countAllTargets,
  countFound,
  isEndingUnlocked,
  isPlanetComplete,
  recommendedPlanet,
} from '../src/logic/progress';

const allIds = PLANETS.flatMap((planet) => planet.targets.map((target) => target.id));
const [first, second, third] = PLANETS;
const idsOf = (planet: (typeof PLANETS)[number]): string[] => planet.targets.map(({ id }) => id);

describe('scan progress', () => {
  it('has five targets on every planet', () => {
    expect(countAllTargets(PLANETS)).toBe(PLANETS.length * 5);
  });

  it('counts scans per planet', () => {
    const scans = new Set([idsOf(first)[0], idsOf(first)[1], idsOf(second)[0]]);
    expect(countFound(first, scans)).toBe(2);
    expect(countFound(second, scans)).toBe(1);
    expect(countAllFound(PLANETS, scans)).toBe(3);
  });

  it('ignores ids it does not know', () => {
    expect(countAllFound(PLANETS, new Set(['somewhere/else']))).toBe(0);
  });

  it('knows when one planet is complete', () => {
    expect(isPlanetComplete(first, new Set(idsOf(first)))).toBe(true);
    expect(isPlanetComplete(first, new Set(idsOf(first).slice(1)))).toBe(false);
  });

  it('suggests planets in visiting order and skips finished ones', () => {
    expect(recommendedPlanet(PLANETS, new Set())).toBe(first);
    expect(recommendedPlanet(PLANETS, new Set(idsOf(first)))).toBe(second);
    expect(recommendedPlanet(PLANETS, new Set([...idsOf(first), ...idsOf(second)]))).toBe(third);
    expect(recommendedPlanet(PLANETS, new Set(allIds))).toBeUndefined();
  });
});

describe('the ending', () => {
  it('stays locked while any one of the discoveries is missing', () => {
    for (const missing of allIds) {
      const scans = new Set(allIds.filter((id) => id !== missing));
      expect(isEndingUnlocked(PLANETS, scans)).toBe(false);
    }
  });

  it('opens as soon as everything is found', () => {
    expect(isEndingUnlocked(PLANETS, new Set(allIds))).toBe(true);
  });

  it('cannot be opened by unknown ids or by having no planets', () => {
    const fake = new Set(allIds.map((_, index) => `fake-${index}`));
    expect(isEndingUnlocked(PLANETS, fake)).toBe(false);
    expect(isEndingUnlocked([], new Set())).toBe(false);
  });
});
