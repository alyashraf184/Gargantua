import { STAR_MAP } from '../config/tuning';
import type { Planet, StarSystem } from '../data/types';
import type { Point } from './lens';

/**
 * Works out where everything on the star map goes, from the data alone. A new
 * planet or a whole new system in data/planets.ts shows up here by itself.
 */

export interface MapSpot extends Point {
  /** The planet's full name, such as "TRAPPIST-1 e". */
  name: string;
  /** Radius, in pixels. */
  size: number;
  /** Half the width of its orbit, in pixels. */
  orbit: number;
  /** Where on the orbit it sits, in radians. 0 is right, and it goes clockwise. */
  angle: number;
}

/** A planet the player can fly to. */
export interface PlanetSpot extends MapSpot {
  planet: Planet;
}

export interface SystemSpot extends Point {
  system: StarSystem;
  starSize: number;
  planets: PlanetSpot[];
  /** Neighbors you cannot visit. They are only small dots. */
  dots: MapSpot[];
}

const FULL_TURN = Math.PI * 2;
/** Turning by this angle again and again never puts two things in line. */
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

function starSizeOf(system: StarSystem): number {
  return STAR_MAP.sunSize * system.starRadiusSuns.value ** STAR_MAP.starSizePower;
}

export function layoutSystem(system: StarSystem, allPlanets: readonly Planet[]): SystemSpot {
  const firstAngle = (STAR_MAP.firstPlanetAngle * Math.PI) / 180;
  const visitable = allPlanets.filter((planet) => planet.system === system.id);

  const widestAu = Math.max(
    ...system.planets.map(({ orbitAu }) => orbitAu),
    ...visitable.map(({ orbitAu }) => orbitAu.value),
  );
  const pixelsPerAu = Math.min(STAR_MAP.pixelsPerAu, STAR_MAP.widestOrbit / widestAu);
  const onOrbit = (orbitAu: number, angle: number): Point & { orbit: number } => {
    const orbit = starSizeOf(system) + STAR_MAP.orbitGap + orbitAu * pixelsPerAu;
    return {
      orbit,
      x: system.map.x + Math.cos(angle) * orbit,
      y: system.map.y + Math.sin(angle) * orbit * STAR_MAP.orbitTilt,
    };
  };

  // Planets you can visit are spread evenly, so their names have room.
  const planets = visitable.map((planet, index): PlanetSpot => {
    const angle = firstAngle + (index / visitable.length) * FULL_TURN;
    const size =
      STAR_MAP.planetBaseSize + STAR_MAP.planetSizePerEarth * planet.radiusEarths.value;
    return { planet, name: planet.name, size, angle, ...onOrbit(planet.orbitAu.value, angle) };
  });

  const taken = new Set(planets.map(({ name }) => name));
  const dots = system.planets
    .map((sibling) => ({ ...sibling, name: `${system.name} ${sibling.name}` }))
    .filter(({ name }) => !taken.has(name))
    .map(({ name, orbitAu, radiusEarths }, index): MapSpot => {
      const angle = firstAngle + (index + 1) * GOLDEN_ANGLE;
      const size = STAR_MAP.dotBaseSize + STAR_MAP.dotSizePerEarth * radiusEarths;
      return { name, size, angle, ...onOrbit(orbitAu, angle) };
    });

  return { system, ...system.map, starSize: starSizeOf(system), planets, dots };
}

/** Points along the widest orbit of a system, plus its star. */
function outlineOf(spot: SystemSpot): Point[] {
  const widest = Math.max(spot.starSize, ...[...spot.planets, ...spot.dots].map((p) => p.orbit));
  const points: Point[] = [{ x: spot.x, y: spot.y }];
  for (let step = 0; step < 32; step++) {
    const angle = (step / 32) * FULL_TURN;
    points.push({
      x: spot.x + Math.cos(angle) * widest,
      y: spot.y + Math.sin(angle) * widest * STAR_MAP.orbitTilt,
    });
  }
  return points;
}

/** The emptiest place in the sky: as far as possible from every system and edge. */
export function quietSpot(systems: readonly SystemSpot[]): Point {
  const { left, right, top, bottom } = STAR_MAP.sky;
  const busy = systems.flatMap((system) => [...outlineOf(system), ...system.planets]);
  let best: Point = { x: (left + right) / 2, y: (top + bottom) / 2 };
  let bestRoom = -Infinity;
  for (let y = top; y <= bottom; y += 10) {
    for (let x = left; x <= right; x += 10) {
      const toEdge = Math.min(x - left, right - x, y - top, bottom - y);
      const toOthers = Math.min(...busy.map((point) => Math.hypot(point.x - x, point.y - y)));
      const room = Math.min(toEdge, toOthers);
      if (room > bestRoom) {
        bestRoom = room;
        best = { x, y };
      }
    }
  }
  return best;
}
