import { describe, expect, it } from 'vitest';
import { STAR_MAP } from '../src/config/tuning';
import { PLANETS, SYSTEMS } from '../src/data/planets';
import type { Planet, StarSystem } from '../src/data/types';
import type { Point } from '../src/logic/lens';
import { starColor } from '../src/logic/starColor';
import { routeOf, seenBesideNames } from '../src/logic/route';
import { layoutSystem, quietSpot, roomAround, type SystemSpot } from '../src/logic/starMapLayout';

const away = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const { sky } = STAR_MAP;

function first<T>(list: readonly T[]): T {
  const item = list[0];
  if (item === undefined) throw new Error('This list should not be empty.');
  return item;
}

/** Everything a map needs so that you can see and click every place on it. */
function expectGoodMap(systems: readonly SystemSpot[], planets: readonly Planet[]): void {
  const spots = systems.flatMap((system) => system.planets);
  expect(spots.map(({ planet }) => planet.id).sort()).toEqual(planets.map(({ id }) => id).sort());

  for (const spot of spots) {
    expect(spot.x - spot.size).toBeGreaterThan(sky.left);
    expect(spot.x + spot.size).toBeLessThan(sky.right);
    expect(spot.y - spot.size).toBeGreaterThan(sky.top);
    expect(spot.y + spot.size).toBeLessThan(sky.bottom);
    for (const system of systems) {
      expect(away(spot, system)).toBeGreaterThan(spot.size + system.starSize);
    }
    for (const other of spots) {
      if (other !== spot) expect(away(spot, other)).toBeGreaterThan(spot.size + other.size + 16);
    }
  }

  const quiet = quietSpot(systems);
  expect(quiet.x).toBeGreaterThan(sky.left + STAR_MAP.secretRingRadius);
  expect(quiet.x).toBeLessThan(sky.right - STAR_MAP.secretRingRadius);
  expect(quiet.y).toBeGreaterThan(sky.top + STAR_MAP.secretRingRadius);
  expect(quiet.y).toBeLessThan(sky.bottom - STAR_MAP.secretRingRadius);
  for (const spot of spots) {
    expect(away(quiet, spot)).toBeGreaterThan(spot.size + STAR_MAP.secretRingRadius * 2);
  }
}

describe('the star map', () => {
  const systems = SYSTEMS.map((system) => layoutSystem(system, PLANETS));

  it('has room for every place, and one quiet corner', () => {
    expectGoodMap(systems, PLANETS);
  });

  it('never puts a name on top of a star or of another name', () => {
    for (const system of systems) {
      expect(roomAround(system.planets, system, system.starSize)).toBeGreaterThan(0);
    }
  });

  it('shows the neighbors as dots, and nobody twice', () => {
    for (const { system, planets, dots } of systems) {
      expect(planets.length + dots.length).toBe(system.planets.length);
      const names = [...planets, ...dots].map(({ name }) => name);
      expect(new Set(names).size).toBe(names.length);
    }
  });

  it('puts planets that are farther from their star on wider orbits', () => {
    for (const { planets } of systems) {
      const byDistance = [...planets].sort(
        (a, b) => a.planet.orbitAu.value - b.planet.orbitAu.value,
      );
      const orbits = byDistance.map(({ orbit }) => orbit);
      expect([...orbits].sort((a, b) => a - b)).toEqual(orbits);
    }
  });

  it('draws bigger stars and planets bigger', () => {
    const bySize = [...systems].sort(
      (a, b) => a.system.starRadiusSuns.value - b.system.starRadiusSuns.value,
    );
    const sizes = bySize.map(({ starSize }) => starSize);
    expect([...sizes].sort((a, b) => a - b)).toEqual(sizes);
  });

  it('makes room for a new planet all by itself', () => {
    const model = first(PLANETS);
    const extra: Planet = {
      ...model,
      id: 'made-up',
      name: 'TRAPPIST-1 d',
      orbitAu: { ...model.orbitAu, value: 0.02227 },
    };
    const planets = [...PLANETS, extra];
    expectGoodMap(SYSTEMS.map((system) => layoutSystem(system, planets)), planets);
  });

  it('makes room for a new star system, even one with very wide orbits', () => {
    // The sky is full by now, so the made-up star takes the place of a real one.
    const place = 'lp-791-18';
    const modelSystem = first(SYSTEMS);
    const model = first(PLANETS);
    const far: StarSystem = {
      ...modelSystem,
      id: 'made-up',
      name: 'Made Up',
      planets: [
        { name: 'b', orbitAu: 0.4, radiusEarths: 1 },
        { name: 'c', orbitAu: 6, radiusEarths: 11 },
      ],
      map: { x: 1096, y: 410, widest: 100 },
    };
    const planet: Planet = {
      ...model,
      id: 'made-up-b',
      name: 'Made Up b',
      system: 'made-up',
      orbitAu: { ...model.orbitAu, value: 0.4 },
    };
    const planets = [...PLANETS.filter(({ system }) => system !== place), planet];
    const systems = [...SYSTEMS.filter(({ id }) => id !== place), far];
    const all = systems.map((system) => layoutSystem(system, planets));
    expectGoodMap(all, planets);
    for (const { orbit } of all.flatMap(({ dots }) => dots)) expect(orbit).toBeLessThan(320);
  });
});

describe('the trip of Lima on the map', () => {
  const systems = SYSTEMS.map((system) => layoutSystem(system, PLANETS));
  const spot = quietSpot(systems);
  const stops = [...PLANETS].sort((a, b) => a.visitOrder - b.visitOrder).map(({ id }) => id);
  const ways = routeOf(systems, stops, spot, 132);
  const places = systems.flatMap(({ planets }) => planets);

  it('goes from planet to planet, and ends at her signal', () => {
    expect(ways).toHaveLength(stops.length);
    ways.forEach((way, index) => {
      const from = places.find(({ planet }) => planet.id === stops[index])!;
      expect(away(way[0]!, from)).toBeLessThan(1);
      const to = places.find(({ planet }) => planet.id === stops[index + 1]);
      if (to) expect(away(way.at(-1)!, to)).toBeLessThan(1);
      else expect(away(way.at(-1)!, spot)).toBeLessThan(80);
    });
  });

  it('never runs through a star, or through a planet on the way to another one', () => {
    ways.forEach((way, index) => {
      for (const point of way) {
        for (const star of systems) expect(away(point, star)).toBeGreaterThan(star.starSize + 4);
        for (const place of places) {
          if (place.planet.id === stops[index] || place.planet.id === stops[index + 1]) continue;
          expect(away(point, place)).toBeGreaterThan(place.size + 4);
        }
        expect(point.x).toBeGreaterThan(40);
        expect(point.x).toBeLessThan(1240);
        expect(point.y).toBeGreaterThan(sky.top);
        expect(point.y).toBeLessThan(sky.bottom);
      }
    });
  });

  it('is one spiral that never crosses itself', () => {
    const line = ways.flatMap((way, index) => (index === 0 ? way : way.slice(1)));
    const side = (a: Point, b: Point, c: Point): number => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
    const crosses = (i: number, j: number): boolean => {
      const [a, b, c, d] = [line[i]!, line[i + 1]!, line[j]!, line[j + 1]!];
      return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
    };
    for (let i = 0; i < line.length - 1; i++) {
      for (let j = i + 2; j < line.length - 1; j++) expect(crosses(i, j), `${i} and ${j}`).toBe(false);
    }
  });

  it('hides behind the names, and only there', () => {
    const [place] = places;
    expect(seenBesideNames({ x: place!.x, y: place!.y + place!.size + 16 }, places)).toBe(0);
    expect(seenBesideNames(spot, places)).toBe(1);
  });
});

describe('the color of a star', () => {
  it('goes from red to white to blue as stars get hotter', () => {
    const blueness = [1500, 2566, 3500, 5172, 5772, 9000, 30000].map((kelvin) => {
      const [red, , blue] = starColor(kelvin);
      return blue / red;
    });
    expect([...blueness].sort((a, b) => a - b)).toEqual(blueness);
  });

  it('always stays a real color', () => {
    for (let kelvin = 500; kelvin < 40000; kelvin += 333) {
      for (const part of starColor(kelvin)) {
        expect(part).toBeGreaterThanOrEqual(0);
        expect(part).toBeLessThanOrEqual(1);
      }
    }
  });
});
