import { describe, expect, it } from 'vitest';
import { planetById } from '../src/data/planets';
import { placeAt, stepComfort } from '../src/logic/comfort';
import { terrainFor } from './helpers';

const furnace = planetById('55-cancri-e');
const { layout, hazard } = furnace;
const ground = (x: number): number => terrainFor(furnace).groundY(x);

describe('suit comfort', () => {
  it('is safe at the ship and in the shade, and harsh in the open', () => {
    expect(placeAt(layout, layout.shipX, ground(layout.shipX))).toBe('safe');
    const shade = layout.shelters[0];
    expect(placeAt(layout, shade.from + 10, ground(shade.from + 10))).toBe('safe');
    expect(placeAt(layout, shade.to + 60, ground(shade.to + 60))).toBe('harsh');
  });

  it('only counts lava when the feet are in it', () => {
    const pool = layout.pools[0];
    const middle = (pool.from + pool.to) / 2;
    expect(placeAt(layout, middle, ground(middle))).toBe('pool');
    expect(placeAt(layout, middle, pool.y - 40)).toBe('harsh');
  });

  it('empties and refills in the promised time', () => {
    expect(stepComfort(1, 'harsh', hazard, hazard.drainSeconds)).toBeCloseTo(0);
    expect(stepComfort(0, 'safe', hazard, hazard.refillSeconds)).toBeCloseTo(1);
  });

  it('never leaves the range from 0 to 1', () => {
    expect(stepComfort(0.1, 'pool', hazard, 100)).toBe(0);
    expect(stepComfort(0.9, 'safe', hazard, 100)).toBe(1);
  });

  it('is gentle on e, mild on h, and serious on 55 Cancri e', () => {
    const e = planetById('trappist-1e').hazard.drainSeconds;
    const h = planetById('trappist-1h').hazard.drainSeconds;
    expect(e).toBeGreaterThan(h);
    expect(h).toBeGreaterThan(hazard.drainSeconds * 3);
  });
});
