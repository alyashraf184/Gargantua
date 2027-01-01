import { VIEW } from '../config/tuning';
import { between, clamp01, ramp } from './ease';
import type { Point } from './lens';

/**
 * The flight at warp speed, as a camera behind the ship sees it. Everything depends on a single
 * number: how many seconds have passed. So a still picture of any moment is free.
 */

/** Where a flight ends: right in front of the planet, or so far out that the rocks still come. */
export type WarpEnd = 'planet' | 'outskirts';

export const WARP = {
  /** The engine charges until now. Then the ship tears away, and the camera is pulled after it. */
  jump: 1.9,
  cameraAfter: 0.2,
  /** Everything stops, and space is just space again. */
  exit: 5.7,
  /** The whole flight, for both ends. */
  seconds: { planet: 8.8, outskirts: 7.9 },
  /** Somebody who skips the rocks has just been out here. For them, the flight begins at this moment. */
  shortFrom: 4.6,
} as const;

/** How deep the camera flies into the picture per second, at full speed. */
const DEPTH_PER_SECOND = 62;
/** This far into the picture, something looks exactly as big as it is. In pixels. */
export const WARP_LENS = 620;
/** The point that everything comes from. */
export const AHEAD: Point = { x: VIEW.width / 2, y: 322 };

/** From 0 (the stars stand still) to 1 (as fast as it gets). */
export function warpSpeed(age: number): number {
  const starts = WARP.jump + WARP.cameraAfter;
  // Before the jump, the ship pulls a little already.
  const creeps = 0.012 * ramp(age, 0.5, WARP.jump);
  const fast = ramp(age, starts, starts + 0.5) * (0.82 + 0.18 * ramp(age, starts, WARP.exit - 0.4));
  const stops = 1 - ramp(age, WARP.exit - 0.1, WARP.exit + 0.42);
  const drifts = 0.01 * ramp(age, WARP.exit, WARP.exit + 0.5) * (1 - ramp(age, WARP.exit + 1, WARP.seconds.planet));
  return Math.max(creeps, fast) * stops + drifts;
}

/** All small steps added up once, so that every moment knows how far we have come. */
const STEP = 1 / 60;
const WAY: readonly number[] = (() => {
  const way = [0];
  for (let i = 0; i * STEP < WARP.seconds.planet + 1; i++) {
    way.push(way[i] + warpSpeed((i + 0.5) * STEP) ** 1.4 * DEPTH_PER_SECOND * STEP);
  }
  return way;
})();

/** How deep into the picture we have flown so far. */
export function warpDepth(age: number): number {
  const at = Math.min(WAY.length - 1.001, Math.max(0, age / STEP));
  const before = Math.floor(at);
  return between(WAY[before], WAY[before + 1], at - before);
}

/** How long the light of a star gets drawn out, in the same unit as the depth. */
export const streakOf = (age: number): number => 19 * warpSpeed(age) ** 1.6;

/* ---------- the planet ---------- */

/** Where the planet ends up in the picture, and how big it is then. */
const PLANET: Readonly<Record<WarpEnd, Point & { radius: number }>> = {
  planet: { x: 812, y: 452, radius: 372 },
  outskirts: { x: 742, y: 300, radius: 46 },
};
/** How much farther away it is in the moment when we drop out of the warp. */
const PLANET_FAR = 170;

export interface PlanetShot extends Point {
  radius: number;
  /** 0 is invisible. */
  light: number;
}

/** First it is a dot, then it rushes up at you, and then it slows down and only creeps closer. */
export function planetAt(age: number, end: WarpEnd): PlanetShot {
  const since = age - WARP.exit + 0.16;
  const { x, y, radius } = PLANET[end];
  const rushes = 1 - clamp01(since / 1.15);
  const creeps = 1 - ramp(age, WARP.exit, WARP.seconds[end] + 0.6);
  const far = 1 + PLANET_FAR * rushes ** 4.2 + 0.2 * creeps;
  const aside = clamp01(1 / far) ** 0.9;
  return {
    x: between(AHEAD.x, x, aside),
    y: between(AHEAD.y, y, aside),
    radius: radius / far,
    light: ramp(since, 0, 0.14),
  };
}

/* ---------- the ship ---------- */

export interface ShipShot extends Point {
  radius: number;
  /** In radians. */
  roll: number;
  /** How bright the engine is. 1 is normal. */
  fire: number;
  light: number;
}

/**
 * It waits right in front of the camera and charges its engine. Then it is gone: for a moment it is
 * only a dot. The camera catches up, and after the stop the ship glides on, toward the planet.
 */
export function shipAt(age: number, end: WarpEnd): ShipShot {
  const { jump, exit, seconds } = WARP;
  const charge = ramp(age, 0.35, jump);
  const gone = clamp01((age - jump) / 0.26);
  const back = ramp(age, jump + 0.55, jump + 1.9);
  const stops = ramp(age, exit - 0.02, exit + 0.5);
  const glides = ramp(age, exit + 0.35, seconds[end] + 0.5);

  const waits = between(96, 88, charge);
  const inWarp = between(2.5, 27, back);
  const before = waits * Math.exp(-4.1 * gone ** 1.3);
  const near = between(between(before, inWarp, ramp(age, jump + 0.3, jump + 0.6)), 58, stops);
  const radius = between(near, end === 'planet' ? 9 : 13, glides);

  const planet = planetAt(age, end);
  const sways = ramp(age, jump + 0.8, jump + 2) * (1 - stops);
  const bend = bendAt(age);
  const leans = bendAt(age + 0.12).x - bendAt(age - 0.12).x;
  const low = between(132, 0, gone);
  const start = { x: AHEAD.x, y: AHEAD.y + low + 20 * back + 128 * stops + Math.sin(age * 1.7) * 3 * (1 - gone) };
  const goal = { x: between(AHEAD.x, planet.x, end === 'planet' ? 0.5 : 0.86), y: between(AHEAD.y, planet.y, end === 'planet' ? 0.3 : 0.8) };
  return {
    x: between(start.x, goal.x, glides) + bend.x * 0.9 + sways * Math.sin(age * 3.1) * 7,
    y: between(start.y, goal.y, glides) + bend.y * 0.9 + sways * Math.sin(age * 2.4 + 1) * 6,
    radius,
    roll: 0.05 * Math.sin(age * 0.8) + sways * leans * 0.011,
    fire: 0.55 + 1.15 * charge * (1 - stops) + 0.1 * stops,
    light: 1,
  };
}

/* ---------- light ---------- */

/** Goes up quickly and down slowly, once. */
const burst = (age: number, at: number, fades: number): number => (age < at ? 0 : Math.min(1, (age - at) / 0.05) * Math.exp(-(age - at) / fades));

export interface WarpLight {
  /** The light in the middle, where all stars crowd together. */
  core: number;
  /** The walls of light around us. */
  tunnel: number;
  /** The normal sky with its stars. */
  sky: number;
  /** A soft flash, at the jump and at the stop. */
  flash: number;
  /** The ring of light that the jump leaves behind: how big it is, and how bright. */
  ring: { radius: number; light: number };
  /** The edge of the bubble around the ship. */
  bubble: number;
}

export function lightAt(age: number): WarpLight {
  const { jump, exit } = WARP;
  const speed = warpSpeed(age);
  const isOut = age > (jump + exit) / 2;
  const since = age - (isOut ? exit : jump);
  return {
    core: 0.16 * ramp(age, 0.4, jump) + 0.9 * speed ** 1.5,
    tunnel: ramp(speed, 0.16, 0.95),
    sky: isOut ? ramp(age, exit + 0.02, exit + 0.5) : 1 - ramp(speed, 0.02, 0.3),
    flash: 0.85 * burst(age, jump, 0.16) + 0.7 * burst(age, exit, 0.24),
    ring: { radius: since > 0 ? 1500 * (1 - Math.exp(-since * 1.9)) : 0, light: since > 0 ? (isOut ? 0.6 : 1) * Math.exp(-since * 3.4) : 0 },
    bubble: (ramp(age, 0.7, jump) * 0.5 + ramp(speed, 0.3, 1) * 0.5) * (1 - ramp(age, exit, exit + 0.35)),
  };
}

/**
 * The way through the stars is not straight. This is how far the end of it has moved aside, in
 * pixels. The ship leans into the curves, like somebody on a bicycle.
 */
export function bendAt(age: number): Point {
  const strong = ramp(age, WARP.jump + 0.7, WARP.jump + 1.6) * (1 - ramp(age, WARP.exit - 0.7, WARP.exit - 0.05));
  const along = age - WARP.jump;
  return { x: strong * 132 * Math.sin(along * 1.75), y: strong * 62 * Math.sin(along * 2.3 + 0.9) };
}

/** How much the camera trembles, in pixels. */
export function shakeAt(age: number): number {
  const { jump, exit } = WARP;
  return 1.6 * ramp(age, 0.6, jump) * (1 - ramp(age, jump, jump + 0.3)) + 13 * burst(age, jump + WARP.cameraAfter, 0.28) + 2.1 * warpSpeed(age) + 9 * burst(age, exit, 0.3);
}

/* ---------- stars that we pass ---------- */

/** Other suns on the way. Each one is next to us at its own moment: how far aside, and how big it is. */
const PASSES = [
  { at: 2.95, turn: 2.75, aside: 2.5, size: 0.3 },
  { at: 3.85, turn: -0.35, aside: 2.1, size: 0.36 },
  { at: 4.75, turn: 1.85, aside: 2.9, size: 0.42 },
] as const;
export const PASS_TIMES: readonly number[] = PASSES.map(({ at }) => at);
/** The sun of the planet swings past us while we stop. It stays outside of the picture, and from there it shines on the planet. */
const SUN: Readonly<Record<WarpEnd, Point & { radius: number }>> = {
  planet: { x: -96, y: -40, radius: 118 },
  outskirts: { x: 250, y: 168, radius: 30 },
};

export interface SunShot extends Point {
  radius: number;
  light: number;
}

export function passingSuns(age: number, end: WarpEnd): SunShot[] {
  const suns = PASSES.map(({ at, turn, aside, size }): SunShot => {
    const depth = (at - age) * DEPTH_PER_SECOND * 0.42;
    if (depth <= 0.25 || depth > 34) return { ...AHEAD, radius: 1, light: 0 };
    const scale = WARP_LENS / depth;
    return {
      x: AHEAD.x + Math.cos(turn) * aside * scale,
      y: AHEAD.y + Math.sin(turn) * aside * scale,
      radius: size * scale,
      light: ramp(34 - depth, 0, 22),
    };
  });
  const { x, y, radius } = SUN[end];
  const since = age - WARP.exit + 0.16;
  const far = 1 + 90 * (1 - clamp01(since / 0.85)) ** 3.4;
  suns.push({
    x: between(AHEAD.x, x, 1 / far),
    y: between(AHEAD.y, y, 1 / far),
    radius: radius / far,
    light: ramp(since, 0, 0.12),
  });
  return suns;
}
