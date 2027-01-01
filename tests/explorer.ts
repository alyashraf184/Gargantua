import { GEYSER, UPDRAFT } from '../src/config/adventureTuning';
import type { Adventure, GeyserPlan, Updraft } from '../src/data/adventure';
import type { Planet } from '../src/data/types';
import { Winds } from '../src/logic/adventure/winds';
import { placeAt, stepComfort, type Place } from '../src/logic/comfort';
import { closestOn, spotOn, type Curve } from '../src/logic/lightCurves';
import { LightRides } from '../src/logic/lightRides';
import type { Terrain } from '../src/logic/terrain';
import { createWalker, stepWalker, throwUp, type Walker, type WalkerBody, type WalkerInput } from '../src/logic/walker';
import type { Tide } from '../src/logic/adventure/floes';
import { FloeMap, RIDE_SECONDS } from './floeMap';
import { bodyFor, terrainFor, TICK } from './helpers';

/**
 * A robot that explores a whole planet with the game's own movement code.
 *
 * Starting at the ship, it tries many walks and jumps from every spot it can
 * stand on, and writes down where each one ends. The result is a map of all the
 * places a player can get to, and of how to get back.
 */

/** Spots closer together than this count as the same spot. */
const SPOT_SIZE = 10;
/** In the water, the robot swims from the middle of one square to the middle of the next. */
const SQUARE = 36;
/** Water and thick air stop everybody about this many seconds after the last stroke. */
const GLIDE_SECONDS = 0.09;
/** No stroke to the next square takes longer than this many ticks. */
const LONG_STROKE = 300;

export interface Move {
  direction: -1 | 1;
  /**
   * Ticks of running before the jump. Undefined means just walk. In the air above
   * a geyser or in rising air, it is the time before the direction key is pressed.
   */
  runUp?: number;
  /** Ticks the direction key is held after takeoff. */
  hold?: number;
  /** Press the other way after letting go, to land more precisely. */
  brake?: boolean;
  /** Wait for a geyser that throws you this high above the ground. */
  thrown?: number;
  /** Wait on a thin platform until it breaks. */
  falls?: boolean;
  /** Jump straight up into rising air and let it carry you. */
  floats?: boolean;
  /** Wait for a storm, and jump with it in your back. */
  isStormy?: boolean;
  /** Wait until the volcano wakes up, and hot air comes out of the chimneys. */
  isHot?: boolean;
  /** Wait until all ice floes rest like this. */
  tide?: Tide;
  /** Stay on a floe until it rests at its other place. */
  rides?: boolean;
  /** Swim to the next square: to the left (-1) or right, and up (-1) or down. */
  swims?: { across: -1 | 0 | 1; down: -1 | 0 | 1 };
  /**
   * Switch to Reality View, let the golden path with this number carry you to this
   * place on it, and switch back.
   */
  glides?: { path: number; to: number };
}

/** Somebody this close to a golden path tries whether they can get onto it. */
const SEES_LIGHT = 90;
/** Right below a golden path, a dream stone is a place to get off. */
const STONE_BELOW = 34;
/** Getting onto a path, riding it, and landing never take longer than this many seconds. */
const GLIDE_SECONDS_AT_MOST = { on: 1.5, along: 40, off: 3 };

/** The keys of one tick. */
export interface MoveKeys {
  direction: -1 | 0 | 1;
  jump: boolean;
  /** Only while swimming: up is -1 and down is 1. */
  swims?: -1 | 0 | 1;
}

export const MOVES: readonly Move[] = ([-1, 1] as const).flatMap((direction) => [
  { direction },
  ...[0, 30].flatMap((runUp) =>
    [18, 45, 400].flatMap((hold) =>
      [false, true].map((brake) => ({ direction, runUp, hold, brake })),
    ),
  ),
]);

/** All ways to steer in the air, after waiting this many ticks. */
const steering = (waits: readonly number[]): Move[] =>
  ([-1, 1] as const).flatMap((direction) =>
    waits.flatMap((runUp) =>
      [20, 45, 90, 400].flatMap((hold) => [false, true].map((brake) => ({ direction, runUp, hold, brake }))),
    ),
  );

const STROKES: readonly Move[] = ([-1, 0, 1] as const).flatMap((across) =>
  ([-1, 0, 1] as const)
    .filter((down) => across !== 0 || down !== 0)
    .map((down) => ({ direction: across || 1, swims: { across, down } })),
);
/** Jumps out of the water. */
const LEAPS: readonly Move[] = MOVES.filter(({ runUp }) => runUp === 0);

/** From a deck in the sky: walk, or fly up to one of the squares above. */
const TAKE_OFFS: readonly Move[] = [
  ...MOVES.filter(({ runUp }) => runUp === undefined),
  ...STROKES.filter(({ swims }) => swims?.down === -1),
];

/** What to do while a geyser throws you up. The first one goes straight up. */
const RIDES: readonly Move[] = [{ direction: 1, runUp: 0, hold: 0 }, ...steering([0, 100])];

/** How far up to float before steering anywhere, compared with the whole way. */
const FLOATS = [0.4, 0.75, 1.3];

const atBothTides = (moves: readonly Move[]): Move[] =>
  ([0, 1] as const).flatMap((tide) => moves.map((move) => ({ ...move, tide })));
const LEAPS_ONTO_FLOES = atBothTides(LEAPS);
const JUMPS_ONTO_FLOES = atBothTides(MOVES.filter(({ runUp }) => runUp !== undefined));

const STORM_JUMPS: readonly Move[] = MOVES.filter(
  ({ direction, hold = 0 }) => direction === 1 && hold > 18,
).map((move) => ({ ...move, isStormy: true }));

/** An escape in a storm that never stops. Nobody can walk back against it. */
export interface Gale {
  push: number;
  fromX: number;
}

/** A planet the way the robot knows it, with everything that helps it to get around. */
export class Land {
  readonly terrain: Terrain;
  /** Where the robot begins to explore. */
  readonly startX: number;
  /** In an adventure, lava hurts and throws you up, so no way may lead through it. */
  readonly isLavaHot: boolean;
  readonly floes: FloeMap;
  private readonly geysers: readonly GeyserPlan[];
  private readonly updrafts: readonly Updraft[];
  /** The air on an ordinary day, and during a storm. Undefined where there is none. */
  private readonly calmAir: Winds;
  private readonly stormyAir: Winds | undefined;
  private readonly hotAir: Winds;
  /** Number of the first platform that breaks, and how many there are. */
  private readonly firstThin: number;
  private readonly thinCount: number;
  /** The golden paths of Reality View. */
  readonly rides: LightRides;
  /** For every path: the places where it makes sense to get off. */
  private readonly exits: readonly (readonly number[])[];
  /** Numbers of the dream stones. */
  private readonly dreams: readonly number[];

  constructor(
    readonly planet: Planet,
    adventure?: Adventure,
    gale?: Gale,
  ) {
    this.terrain = terrainFor(planet, adventure);
    this.startX = gale?.fromX ?? planet.layout.shipX;
    this.isLavaHot = adventure !== undefined && !planet.layout.sea?.isIcy;
    this.geysers = adventure?.geysers ?? [];
    this.updrafts = adventure?.updrafts ?? [];
    this.firstThin = planet.layout.ledges.length + (adventure?.phantoms.length ?? 0);
    this.thinCount = adventure?.brittle?.length ?? 0;
    this.floes = new FloeMap(adventure?.floes ?? [], this.terrain, this.firstThin + this.thinCount);
    this.rides = new LightRides(adventure && !gale ? (planet.layout.lightPaths ?? []) : []);
    this.dreams = (adventure?.phantoms ?? []).map((_, index) => planet.layout.ledges.length + index);
    this.exits = this.rides.curves.map((curve) => (curve.isLoop ? this.stonesBelow(curve) : [0, curve.length]));
    // Side winds are left out. People steer against them without thinking.
    const airWith = (storm: number, isHot = false): Winds => {
      const roofs = [...planet.layout.shelters, ...(adventure?.roofs ?? [])];
      const winds = new Winds({ winds: [], updrafts: this.updrafts }, this.terrain, roofs);
      winds.gale = storm;
      winds.isHot = isHot;
      winds.step(1);
      return winds;
    };
    this.calmAir = airWith(gale?.push ?? 0);
    this.hotAir = airWith(0, true);
    this.stormyAir = adventure?.storm && !gale ? airWith(adventure.storm.push) : undefined;
  }

  /** The places on a round path that are right above the middle of a dream stone. */
  private stonesBelow(curve: Curve): number[] {
    return this.dreams.flatMap((number) => {
      const { x, y, width } = this.terrain.ledges[number];
      const spot = closestOn(curve, x + width / 2, y - STONE_BELOW / 2, STONE_BELOW);
      return spot && spotOn(curve, spot.distance).y <= y ? [spot.distance] : [];
    });
  }

  /** Reality View takes the dream stones away, and leaving it brings them back. */
  showDreams(isShown: boolean): void {
    const { goneLedges } = this.terrain;
    for (const number of this.dreams) {
      if (isShown) goneLedges.delete(number);
      else goneLedges.add(number);
    }
  }

  private glidesAt({ x, y }: Pick<Walker, 'x' | 'y'>): Move[] {
    return this.rides.curves.flatMap((curve, path) => {
      if (!closestOn(curve, x, y, SEES_LIGHT)) return [];
      return this.exits[path].flatMap((to) => ([-1, 1] as const).map((direction) => ({ direction, glides: { path, to } })));
    });
  }

  /** What the air does with somebody during this move. */
  airFor({ isStormy, isHot }: Move): Winds {
    if (isHot) return this.hotAir;
    return (isStormy && this.stormyAir) || this.calmAir;
  }

  /** At which moment does somebody do this here? Undefined if the ice floes do not matter. */
  tideFor({ tide }: Move, walker: Pick<Walker, 'standingOn'>): Tide | undefined {
    return tide ?? this.floes.tideOf(walker);
  }

  /** Every way to jump out of the water from here. */
  leapsAt({ x, y }: Pick<Walker, 'x' | 'y'>): readonly Move[] {
    if (!this.terrain.canLeapFrom(y)) return [];
    return this.floes.isNear(x) ? [...LEAPS, ...LEAPS_ONTO_FLOES] : LEAPS;
  }

  /** Number of the thin platform somebody stands on, or undefined. */
  thinPlatform({ standingOn }: Pick<Walker, 'standingOn'>): number | undefined {
    if (typeof standingOn !== 'number') return undefined;
    const number = standingOn - this.firstThin;
    return number >= 0 && number < this.thinCount ? number : undefined;
  }

  /** Everything worth a try from this very spot. */
  movesAt({ x, y, standingOn }: Pick<Walker, 'x' | 'y' | 'standingOn'>): readonly Move[] {
    if (this.terrain.carries({ y, standingOn })) return [...STROKES, ...this.leapsAt({ x, y })];
    if (this.terrain.sky) return TAKE_OFFS;
    if (this.floes.tideOf({ standingOn }) !== undefined) return [...MOVES, { direction: 1, rides: true }];
    const moves = this.stormyAir ? [...MOVES, ...STORM_JUMPS] : [...MOVES];
    moves.push(...this.glidesAt({ x, y }));
    if (this.floes.isNear(x)) moves.push(...JUMPS_ONTO_FLOES);
    if (this.thinPlatform({ standingOn }) !== undefined) return [...moves, { direction: 1, falls: true }];
    const updraft = this.updrafts.find((it) => Math.abs(it.x - x) < it.width / 2 && it.top < y);
    if (updraft) {
      const ticks = (y - updraft.top) / UPDRAFT.speed / TICK;
      const floats = steering(FLOATS.map((share) => Math.round(ticks * share)));
      moves.push(...floats.map((move) => ({ ...move, floats: true, isHot: updraft.isHot })));
    }
    const geyser = standingOn === 'ground' && this.geysers.find((it) => Math.abs(it.x - x) < GEYSER.reach);
    if (geyser) moves.push(...RIDES.map((ride) => ({ ...ride, thrown: geyser.height })));
    return moves;
  }
}

export interface Step {
  move: Move;
  to: string;
  /** How long the move spends in which kind of place. */
  exposure: { place: Place; seconds: number }[];
  /** True if it ends somewhere else when a key is released a moment too early or too late. */
  isFragile?: boolean;
}

export interface Spot {
  x: number;
  y: number;
  steps: Step[];
}

export interface Exploration {
  start: string;
  spots: Map<string, Spot>;
}

export function keyOf({ standingOn, x, y }: Pick<Walker, 'standingOn' | 'x' | 'y'>): string {
  // Whoever rests without standing on anything floats in the water.
  if (standingOn === null) return `water:${Math.round(x / SQUARE)}:${Math.round(y / SQUARE)}`;
  return `${standingOn}:${Math.round(x / SPOT_SIZE)}`;
}

export interface ExploreOptions {
  /** Jumps only 80% as high and walks a bit slower, to check that levels are forgiving. */
  clumsy?: boolean;
  /** Finds out which jumps need perfect timing. That takes longer. */
  checksTiming?: boolean;
  /** Called for every place the robot comes through, also in the air. */
  onTheWay?: (x: number, y: number) => void;
}

export function explore(land: Land, { clumsy, checksTiming, onTheWay }: ExploreOptions = {}): Exploration {
  const perform = moverOn(land, clumsy, onTheWay);
  const first = createWalker(land.terrain, land.startX);
  const start = keyOf(first);
  const spots = new Map<string, Spot>([[start, { x: first.x, y: first.y, steps: [] }]]);
  const queue: { key: string; walker: Walker }[] = [{ key: start, walker: first }];

  for (let next = queue.pop(); next; next = queue.pop()) {
    const spot = spots.get(next.key);
    for (const move of land.movesAt(next.walker)) {
      const walker = { ...next.walker };
      const exposure = perform(move, walker);
      if (!exposure) continue;
      const key = keyOf(walker);
      const isFragile = checksTiming ? needsPerfectTiming(perform, move, next.walker, walker) : undefined;
      spot?.steps.push({ move, to: key, exposure, isFragile });
      if (!spots.has(key)) {
        spots.set(key, { x: walker.x, y: walker.y, steps: [] });
        queue.push({ key, walker });
      }
    }
  }
  return { start, spots };
}

/**
 * Does one move until the walker stands still again. It changes the walker in
 * place. The answer is null if nobody can or should do this.
 */
export type Mover = (move: Move, walker: Walker) => Step['exposure'] | null;

export function moverOn(land: Land, clumsy = false, onTheWay?: ExploreOptions['onTheWay']): Mover {
  const { planet, terrain, isLavaHot } = land;
  const body = bodyFor(planet);
  if (clumsy) {
    body.gravity /= 0.8;
    body.walkSpeed *= 0.92;
  }
  return (move, walker) => {
    if (move.rides) {
      const place = placeAt(planet.layout, walker.x, walker.y);
      land.floes.ride(walker);
      return [{ place, seconds: RIDE_SECONDS }];
    }
    if (move.glides) return glide(land, move.direction, move.glides, walker, body, onTheWay);
    land.floes.show(land.tideFor(move, walker));
    const exposure: Step['exposure'] = [];
    const air = land.airFor(move);
    const thin = move.falls ? walker.standingOn : undefined;
    if (typeof thin === 'number') terrain.goneLedges.add(thin);
    if (move.thrown !== undefined) throwUp(walker, Math.sqrt(2 * body.gravity * move.thrown));
    let hasEnded = true;
    for (const keys of keysFor(move, walker, terrain)) {
      if (!keys) {
        hasEnded = false;
        break;
      }
      stepWalker(walker, { ...inputFor(keys), ...inAir(air, walker, keys.direction) }, body, terrain, TICK);
      onTheWay?.(walker.x, walker.y);
      const place = placeAt(planet.layout, walker.x, walker.y);
      if (place === 'pool' && isLavaHot) {
        hasEnded = false;
        break;
      }
      const last = exposure.at(-1);
      if (last?.place === place) last.seconds += TICK;
      else exposure.push({ place, seconds: TICK });
    }
    if (typeof thin === 'number') terrain.goneLedges.delete(thin);
    return hasEnded ? exposure : null;
  };
}

/** How far somebody on a path still has to go. On a round one, it only goes forward. */
export function wayLeft({ isLoop, length }: Curve, distance: number, to: number): number {
  return isLoop ? (((to - distance) % length) + length) % length : Math.abs(to - distance);
}

/** Close enough to get off. */
export const IS_THERE = 8;

function glide(
  land: Land,
  direction: -1 | 1,
  { path, to }: NonNullable<Move['glides']>,
  walker: Walker,
  body: WalkerBody,
  onTheWay?: ExploreOptions['onTheWay'],
): Step['exposure'] | null {
  const { rides, terrain, planet } = land;
  const curve = rides.curves[path];
  let seconds = 0;
  const tick = (way: -1 | 0 | 1, isHonest: boolean): void => {
    rides.step(walker, { direction: way, jump: false, holdsJump: false }, body, terrain, TICK, isHonest);
    onTheWay?.(walker.x, walker.y);
    seconds += TICK;
  };
  const during = (most: number, goesOn: () => boolean, way: () => -1 | 0 | 1, isHonest: boolean): void => {
    for (let t = 0; t < most && goesOn(); t += TICK) tick(way(), isHonest);
  };
  rides.letGo();
  land.showDreams(false);
  during(GLIDE_SECONDS_AT_MOST.on, () => !rides.isRiding, () => direction, true);
  const isRight = rides.place?.curve === curve;
  const left = (): number => (rides.place ? wayLeft(curve, rides.place.distance, to) : 0);
  if (isRight) {
    const along = (): -1 | 0 | 1 => (curve.isLoop ? 0 : to === 0 ? -1 : 1);
    during(GLIDE_SECONDS_AT_MOST.along, () => rides.isRiding && left() > IS_THERE, along, true);
  }
  rides.letGo();
  land.showDreams(true);
  if (!isRight) return null;
  during(GLIDE_SECONDS_AT_MOST.off, () => walker.standingOn === null || walker.vx !== 0, () => 0, false);
  return walker.standingOn === null ? null : [{ place: placeAt(planet.layout, walker.x, walker.y), seconds }];
}

/** The robot always jumps as high as it can. Under water, the same key swims up. */
export const inputFor = ({ direction, jump, swims }: MoveKeys): WalkerInput => ({
  direction,
  jump,
  holdsJump: swims === undefined || swims === -1,
  dives: swims === 1,
});

/** What the air adds to the keys. */
export const inAir = (air: Winds, walker: Walker, direction: -1 | 0 | 1): { push: number; lift: number } => ({
  push: air.pushOn(walker, direction),
  lift: air.liftAt(walker.x, walker.y),
});

/** Nobody lets go of a key in exactly the right moment. In ticks. */
const SLOPPY = 5;

/** Does the same jump end somewhere else if a key is released a bit too early or too late? */
export function needsPerfectTiming(perform: Mover, move: Move, from: Walker, end: Walker): boolean {
  const { hold } = move;
  if (!hold) return false;
  return [Math.max(1, hold - SLOPPY), hold + SLOPPY].some((ticks) => {
    const walker = { ...from };
    const isPossible = perform({ ...move, hold: ticks }, walker) !== null;
    return !isPossible || walker.standingOn !== end.standingOn || Math.abs(walker.x - end.x) > 60;
  });
}

/** Longer than any jump. Somebody who still moves after this many ticks never stops. */
const TOO_LONG = 2400;

/**
 * The keys to press for one move, tick by tick, until the walker stands still.
 * It gives up with undefined.
 */
export function* keysFor(move: Move, walker: Walker, terrain: Terrain): Generator<MoveKeys | undefined> {
  if (move.swims) {
    yield* strokeKeys(move.swims, walker, terrain);
    return;
  }
  const fromX = walker.x;
  let releasedAt = -1;
  // Up in the air, there is time to look around before steering anywhere.
  if (move.thrown !== undefined || move.floats) {
    for (let tick = 0; tick < (move.runUp ?? 0); tick++) {
      yield { direction: 0, jump: move.floats === true && tick === 0 };
    }
    yield* keysFor({ ...move, thrown: undefined, floats: undefined, runUp: -1 }, walker, terrain);
    return;
  }
  for (let tick = 0; tick < TOO_LONG; tick++) {
    const keepGoing = !move.falls && isStillGoing(move, walker, tick, fromX);
    let direction: -1 | 0 | 1 = 0;
    if (releasedAt < 0 && keepGoing) direction = move.direction;
    else if (releasedAt < 0) releasedAt = tick;
    if (direction === 0 && move.brake && walker.vx * move.direction > 20) {
      direction = move.direction === 1 ? -1 : 1;
    }
    yield { direction, jump: tick === move.runUp };

    if (releasedAt < 0 || tick <= releasedAt) continue;
    if (walker.standingOn !== null && walker.vx === 0) return;
    if (walker.standingOn === null && terrain.carries(walker)) {
      // Into the water, or into the air! From here on, it is about swimming.
      yield* strokeKeys({ across: 0, down: 0 }, walker, terrain);
      return;
    }
  }
  yield undefined;
}

/** The keys that bring a swimmer there. They are let go early, because a body glides on. */
export function keysToward({ x, y, vx, vy }: Walker, toX: number, toY: number): MoveKeys {
  const keyFor = (way: number, speed: number): -1 | 0 | 1 => {
    const rest = way - speed * GLIDE_SECONDS;
    return Math.abs(rest) < 6 ? 0 : rest > 0 ? 1 : -1;
  };
  return { direction: keyFor(toX - x, vx), jump: false, swims: keyFor(toY - y, vy) };
}

export const isCloseTo = ({ x, y }: Walker, toX: number, toY: number): boolean =>
  Math.hypot(x - toX, y - toY) < 14;

/** Swims to the middle of the next square, and waits there until the water is calm. */
function* strokeKeys(
  { across, down }: NonNullable<Move['swims']>,
  walker: Walker,
  terrain: Terrain,
): Generator<MoveKeys | undefined> {
  const toX = (Math.round(walker.x / SQUARE) + across) * SQUARE;
  let toY = (Math.round(walker.y / SQUARE) + down) * SQUARE;
  // From a deck, the next square can be too close to its top.
  if (walker.standingOn !== null && down === -1 && walker.y - toY < SQUARE / 2) toY -= SQUARE;
  // Close to the surface, the water lifts everybody up. Nobody can rest there.
  while (terrain.isLifting(toY)) toY += (down || -1) * SQUARE;
  toY = Math.max(toY, terrain.floatLine);
  let calmTicks = 0;
  for (let tick = 0; tick < LONG_STROKE; tick++) {
    const { x, y, standingOn } = walker;
    const keys = keysToward(walker, toX, toY);
    // From a deck, everything begins with a jump.
    yield { ...keys, jump: standingOn !== null && keys.swims === -1 };
    calmTicks = walker.x === x && walker.y === y ? calmTicks + 1 : 0;
    if (calmTicks < 3) continue;
    const isStaying = across === 0 && down === 0;
    if (isStaying || walker.standingOn !== null || isCloseTo(walker, toX, toY)) return;
    break;
  }
  // Something is in the way.
  yield undefined;
}

/** Should the direction key still be held? */
function isStillGoing(move: Move, walker: Walker, tick: number, fromX: number): boolean {
  if (move.runUp === undefined || move.hold === undefined) {
    return Math.abs(walker.x - fromX) < SPOT_SIZE && tick < 60;
  }
  const hasLanded = tick > move.runUp && walker.standingOn !== null;
  return tick < move.runUp + move.hold && !hasLanded;
}

/** Every spot from which the robot can walk back to the ship. */
export function spotsWithWayBack({ start, spots }: Exploration): Set<string> {
  const comingFrom = new Map<string, string[]>();
  for (const [key, spot] of spots) {
    for (const step of spot.steps) {
      const list = comingFrom.get(step.to) ?? [];
      list.push(key);
      comingFrom.set(step.to, list);
    }
  }
  const good = new Set([start]);
  const queue = [start];
  for (let key = queue.pop(); key !== undefined; key = queue.pop()) {
    for (const previous of comingFrom.get(key) ?? []) {
      if (!good.has(previous)) {
        good.add(previous);
        queue.push(previous);
      }
    }
  }
  return good;
}

/**
 * The best suit comfort the player can still have at each spot, if they rest in
 * safe places on the way. Spots that cannot be reached in time are missing.
 */
export function bestComfort(planet: Planet, { start, spots }: Exploration): Map<string, number> {
  const best = new Map([[start, 1]]);
  const queue = [start];
  for (let key = queue.pop(); key !== undefined; key = queue.pop()) {
    const spot = spots.get(key);
    if (!spot) continue;
    const restingPlace = placeAt(planet.layout, spot.x, spot.y);
    const level = restingPlace === 'safe' ? 1 : (best.get(key) ?? 0);
    for (const step of spot.steps) {
      let now = level;
      for (const { place, seconds } of step.exposure) {
        now = stepComfort(now, place, planet.hazard, seconds);
        if (now === 0) break;
      }
      if (now > (best.get(step.to) ?? 0) + 0.01) {
        best.set(step.to, now);
        queue.push(step.to);
      }
    }
  }
  return best;
}
