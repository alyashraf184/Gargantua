import { STAR_MAP } from '../config/tuning';
import { clamp01 } from './ease';
import type { Point } from './lens';
import { alongSpiral, onSpiral, PATH_END, PICTURE, type Spot } from './spiral';
import type { PlanetSpot, SystemSpot } from './starMapLayout';

/**
 * The trip of Lima on the star map, as one line without a corner. Around one star it winds
 * like the orbits themselves. From star to star it swings around the spot where her last
 * signal comes from, always a bit closer. So the whole line is one spiral.
 */

/** One way from a stop to the next one, as points close enough together to look round. */
export type Way = readonly Point[];

const STEPS = 72;
const FULL_TURN = Math.PI * 2;
/** The ways between the stars form a ring that is this many times wider than it is high. */
const RING_WIDTH = 1.6;
/** How far a way keeps the direction in which it starts, as a part of its length. */
const SWING = 0.4;
/** Around TRAPPIST-1 there are planets in the way, so the line swings out further. */
const WIDE_SWING = 0.52;

const length = ({ x, y }: Point): number => Math.hypot(x, y);
const minus = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y });
const unit = (way: Point): Point => {
  const long = length(way) || 1;
  return { x: way.x / long, y: way.y / long };
};

/** Around the star, in the direction of the clock, from one orbit to the other. */
function aroundStar(star: Point, from: PlanetSpot, to: PlanetSpot): Way {
  const turn = (((to.angle - from.angle) % FULL_TURN) + FULL_TURN) % FULL_TURN;
  return Array.from({ length: STEPS + 1 }, (_, step) => {
    const share = step / STEPS;
    const angle = from.angle + turn * share;
    const orbit = from.orbit + (to.orbit - from.orbit) * share;
    return { x: star.x + Math.cos(angle) * orbit, y: star.y + Math.sin(angle) * orbit * STAR_MAP.orbitTilt };
  });
}

/** A line that leaves in one direction, and arrives in another one. */
function swing(from: Point, leaves: Point, to: Point, arrives: Point, reach = SWING): Way {
  const handle = length(minus(to, from)) * reach;
  const [a, b] = [
    { x: from.x + leaves.x * handle, y: from.y + leaves.y * handle },
    { x: to.x - arrives.x * handle, y: to.y - arrives.y * handle },
  ];
  return Array.from({ length: STEPS + 1 }, (_, step) => {
    const t = step / STEPS;
    const [p, q, r, s] = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
    return { x: p * from.x + q * a.x + r * b.x + s * to.x, y: p * from.y + q * a.y + r * b.y + s * to.y };
  });
}

/**
 * @param stops the planets, in the order of the trip
 * @param spot where her last signal comes from
 * @param signalWidth how wide the nine lights are drawn there. The line flows into the first one, and then
 *   from light to light, until it ends at the dark spot in the middle.
 */
export function routeOf(systems: readonly SystemSpot[], stops: readonly string[], spot: Point, signalWidth: number): Way[] {
  const places = stops.flatMap((id) => {
    const system = systems.find(({ planets }) => planets.some(({ planet }) => planet.id === id));
    const place = system?.planets.find(({ planet }) => planet.id === id);
    return system && place ? [{ system, place }] : [];
  });
  /** In the direction of the clock around her signal. */
  const around = (place: Point): Point => {
    const from = minus(place, spot);
    return unit({ x: -from.y * RING_WIDTH, y: from.x });
  };
  const ways = places.slice(0, -1).map(({ system, place }, index): Way => {
    const next = places[index + 1];
    if (next.system === system) return aroundStar(system, place, next.place);
    // Whoever leaves a star goes on in the direction of its orbit for a while.
    const isFromGroup = system.planets.length > 1;
    const leaves = isFromGroup
      ? unit({ x: -Math.sin(place.angle), y: Math.cos(place.angle) * STAR_MAP.orbitTilt })
      : around(place);
    return swing(place, leaves, next.place, around(next.place), isFromGroup ? WIDE_SWING : SWING);
  });

  const last = places.at(-1)?.place;
  if (!last) return ways;
  const scale = signalWidth / PICTURE.width;
  const inSignal = ({ x, y }: Spot): Point => ({
    x: spot.x + (x - PICTURE.x - PICTURE.width / 2) * scale,
    y: spot.y + (y - PICTURE.y - PICTURE.height / 2) * scale,
  });
  const [first, soon] = [inSignal(onSpiral(0)), inSignal(onSpiral(0.1))];
  const [inward, onward] = [unit(minus(spot, last)), around(last)];
  const leaves = unit({ x: inward.x + onward.x, y: inward.y + onward.y });
  const inside = alongSpiral(0, PATH_END, STEPS).map(inSignal).slice(1);
  return [...ways, [...swing(last, leaves, first, unit(minus(soon, first))), ...inside]];
}

/** Names stand below their planets. Half as wide as the longest one, and where it begins and ends. */
const NAME = { half: 52, top: 5, bottom: 30, soft: 12 };

/** 1 where the line can be seen, and 0 behind the name of a planet. In between, it fades. */
export function seenBesideNames({ x, y }: Point, planets: readonly Pick<PlanetSpot, 'x' | 'y' | 'size'>[]): number {
  return Math.min(
    1,
    ...planets.map((planet) => {
      const aside = Math.abs(x - planet.x) - NAME.half;
      const above = planet.y + planet.size + NAME.top - y;
      const below = y - (planet.y + planet.size + NAME.bottom);
      return clamp01(Math.max(aside, above, below) / NAME.soft);
    }),
  );
}
