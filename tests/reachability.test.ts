import { describe, expect, it } from 'vitest';
import { SCAN } from '../src/config/tuning';
import { PLANETS } from '../src/data/planets';
import type { Corner, Planet, ScanTarget } from '../src/data/types';
import { bestComfort, explore, Land, spotsWithWayBack, type Exploration } from './explorer';
import { terrainFor } from './helpers';

/** Spots close enough to a target to scan it. */
function spotsNear(planet: Planet, target: ScanTarget, { spots }: Exploration): string[] {
  const y = target.y ?? terrainFor(planet).groundY(target.x);
  return [...spots]
    .filter(([, spot]) => Math.abs(spot.x - target.x) < SCAN.reach && Math.abs(spot.y - y) < 40)
    .map(([key]) => key);
}

function countTraps(map: Exploration): number {
  return map.spots.size - spotsWithWayBack(map).size;
}

describe.each(PLANETS)('$name', (planet) => {
  const map = explore(new Land(planet));
  const clumsyMap = explore(new Land(planet), { clumsy: true });

  it.each(planet.targets.map((target) => ({ title: target.title, target })))(
    'has a way to "$title", even for a clumsy player',
    ({ target }) => {
      expect(spotsNear(planet, target, map).length).toBeGreaterThan(0);
      expect(spotsNear(planet, target, clumsyMap).length).toBeGreaterThan(0);
    },
  );

  it('never traps the player: every spot has a way back to the ship', () => {
    expect(countTraps(map)).toBe(0);
    expect(countTraps(clumsyMap)).toBe(0);
  });

  it('has no ledge that cannot be reached', () => {
    const reached = new Set([...map.spots.keys()].map((key) => key.split(':')[0]));
    const { ledges, blocks = [], sky } = planet.layout;
    // In a sky, the decks take the place of the ground.
    const decks = blocks.flatMap(({ isDeck }, index) => (isDeck ? [String(ledges.length + index)] : []));
    const surfaces = [...(sky ? decks : ['ground']), ...ledges.map((_, index) => String(index))];
    expect(surfaces.filter((surface) => !reached.has(surface))).toEqual([]);
  });

  it('can be explored without the suit running out', () => {
    const comfort = bestComfort(planet, clumsyMap);
    for (const target of planet.targets) {
      const near = spotsNear(planet, target, clumsyMap);
      const best = Math.max(0, ...near.map((key) => comfort.get(key) ?? 0));
      const scanCost = SCAN.seconds / planet.hazard.drainSeconds;
      expect(best - scanCost, target.title).toBeGreaterThan(0.2);
    }
  });
});

describe('the robot explorer itself', () => {
  /** A tiny flat world with one hole or wall in the middle. */
  function worldWith(middleY: number): Land {
    const [planet] = PLANETS;
    const corners: Corner[] = [
      [0, 500], [600, 500], [600, middleY], [900, middleY], [900, 500], [1200, 500],
    ];
    const layout = { ...planet.layout, width: 1200, corners, ledges: [], shipX: 200 };
    return new Land({ ...planet!, layout, targets: [] });
  }
  const farthest = (map: Exploration): number =>
    Math.max(...[...map.spots.values()].map((spot) => spot.x));

  // A jump here is 157 px high, and the last 10 px of a climb are forgiven.
  it('crosses a low wall but not a high one', () => {
    expect(farthest(explore(worldWith(500 - 150)))).toBeGreaterThan(1000);
    expect(farthest(explore(worldWith(500 - 175)))).toBeLessThan(600);
  });

  it('notices a hole that is too deep to climb out of', () => {
    expect(countTraps(explore(worldWith(500 + 150)))).toBe(0);
    expect(countTraps(explore(worldWith(500 + 175)))).toBeGreaterThan(0);
  });
});
