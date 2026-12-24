import { describe, expect, it } from 'vitest';
import { planetById, SYSTEMS } from '../src/data/planets';
import { innerNeighbors } from '../src/logic/neighbors';

const trappist = SYSTEMS.find(({ id }) => id === 'trappist-1')!;

describe('neighbor planets in the sky', () => {
  const seenFromH = innerNeighbors(planetById('trappist-1h'), trappist);

  it('finds all six planets that are closer to the star than h', () => {
    expect(seenFromH.map(({ name }) => name)).toEqual(['b', 'c', 'd', 'e', 'f', 'g']);
  });

  it('agrees with the size on the scan card: g is about 70% as wide as our Moon', () => {
    // The star is 1.03 degrees wide from here, and our Moon is 0.52 from Earth.
    const g = seenFromH.at(-1)!;
    const degrees = g.widthInStars * 1.026;
    expect(degrees / 0.52).toBeGreaterThan(0.62);
    expect(degrees / 0.52).toBeLessThan(0.75);
  });

  it('keeps every neighbor within 50 degrees of the star', () => {
    for (const { farthestDegrees } of seenFromH) {
      expect(farthestDegrees).toBeGreaterThan(10);
      expect(farthestDegrees).toBeLessThan(50);
    }
  });

  it('shows only planets that are closer to the star', () => {
    expect(innerNeighbors(planetById('trappist-1e'), trappist).map((n) => n.name)).toEqual(['b', 'c', 'd']);
  });
});
