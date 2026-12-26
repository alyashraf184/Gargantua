import { describe, expect, it } from 'vitest';
import { SCAN, STONES } from '../src/config/tuning';
import { PLANETS } from '../src/data/planets';
import { targetY } from '../src/logic/nearby';
import { countAwake, isChorus, stoneId, StoneTouch } from '../src/logic/stones';
import { terrainFor } from './helpers';

describe.each(PLANETS)('the stones of $name', (planet) => {
  const { stones } = planet.layout;
  const terrain = terrainFor(planet);

  it('are five, and none of them hides a scan target', () => {
    expect(stones).toHaveLength(5);
    for (const { x, width, height } of stones) {
      for (const target of planet.targets) {
        // In a tall world, one can be deep below the other.
        if (terrain.groundY(x) - height - targetY(target, terrain) > SCAN.reachUpAndDown) continue;
        expect(Math.abs(target.x - x) - width / 2, target.id).toBeGreaterThan(SCAN.reach);
      }
    }
  });

  it('notice a touch once, and again after walking away', () => {
    const touch = new StoneTouch(stones, terrain);
    stones.forEach(({ x }, index) => {
      const y = terrain.groundY(x);
      expect(touch.update(x, y)).toBe(index);
      expect(touch.update(x + 1, y)).toBeUndefined();
      expect(touch.update(x + 400, y)).toBeUndefined();
      expect(touch.update(x, y)).toBe(index);
    });
  });

  it('do not notice somebody far above them', () => {
    const [stone] = stones;
    const high = terrain.groundY(stone.x) - stone.height - (terrain.sky ? STONES.reachInSky : 0) - 20;
    expect(new StoneTouch(stones, terrain).update(stone.x, high)).toBeUndefined();
  });

  it('do not notice somebody walking past at a distance', () => {
    const [stone] = stones;
    const x = stone.x + stone.width / 2 + STONES.reach + 2;
    expect(new StoneTouch(stones, terrain).update(x, terrain.groundY(x))).toBeUndefined();
  });

  it('sing together only when every one of them is awake', () => {
    const names = stones.map((_, index) => stoneId(planet, index));
    expect(new Set(names).size).toBe(stones.length);
    expect(isChorus(planet, new Set(names.slice(1)))).toBe(false);
    expect(countAwake(planet, new Set(names.slice(1)))).toBe(stones.length - 1);
    expect(isChorus(planet, new Set(names))).toBe(true);
  });
});
