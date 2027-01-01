import { VIEW } from '../config/tuning';
import { between, clamp01, ramp } from './ease';
import type { Point } from './lens';
import { LIGHTS_AT, RUSH_FROM, RUSH_TO, TITLE_AT } from './opening';
import { onSpiral, PICTURE } from './spiral';

/**
 * The camera of the opening. Everything in it is real space with three directions: x goes to
 * the right, y goes down, and z goes away from you. Nine planets hang in it, one far behind
 * the other. Only from one single place do they look like a spiral, and the camera ends
 * exactly there.
 *
 * The unit does not matter. The first planet has a radius of about 10 of them.
 */

export interface Place {
  x: number;
  y: number;
  z: number;
}

/** How strongly the lens of the camera magnifies, in pixels. A bigger number is a longer lens. */
export const LENS = 1100;
const MIDDLE: Point = { x: VIEW.width / 2, y: VIEW.height / 2 };

/** How the nine lights stand in the picture at the end of the way back. */
const PICTURE_AT = { x: 640, y: 292, width: 640 };
/** How far away the planets are then. Each one is this many times closer than the one before. */
const DEPTH = { first: 1000, closer: 0.66 };
/** How big they look from there, in pixels. */
const LOOKS = { first: 14, last: 10 };
const COUNT = LIGHTS_AT.length;
const LAST = COUNT - 1;

const depthOf = (at: number): number => DEPTH.first * DEPTH.closer ** at;
/** A place on the path in the picture, compared with the middle of the picture. */
function inPicture(at: number): Point {
  const scale = PICTURE_AT.width / PICTURE.width;
  const { x, y } = onSpiral(at);
  return {
    x: PICTURE_AT.x - MIDDLE.x + (x - PICTURE.x - PICTURE.width / 2) * scale,
    y: PICTURE_AT.y - MIDDLE.y + (y - PICTURE.y - PICTURE.height / 2) * scale,
  };
}
/** The same place in space. */
function inSpace(at: number): Place {
  const { x, y } = inPicture(at);
  const z = depthOf(at);
  return { x: (x * z) / LENS, y: (y * z) / LENS, z };
}

export interface World extends Place {
  radius: number;
  /** Where the lamp of her machine is, on the ground. */
  lamp: Place;
}

/** On which side the lamp is, seen from the middle of the planet. The first one is near the top, where you arrive. */
const LAMPS: readonly Place[] = Array.from({ length: COUNT }, (_, index) => {
  const turn = index * 2.4;
  const aside = index === 0 ? 0.06 : 0.5;
  const down = index === 0 ? -0.985 : Math.sin(turn) * aside;
  const x = index === 0 ? aside : Math.cos(turn) * aside;
  return { x, y: down, z: -Math.sqrt(Math.max(0, 1 - x * x - down * down)) };
});

export const WORLDS: readonly World[] = LAMPS.map((lamp, index) => {
  const middle = inSpace(index);
  const radius = (between(LOOKS.first, LOOKS.last, index / LAST) * middle.z) / LENS;
  return {
    ...middle,
    radius,
    lamp: { x: middle.x + lamp.x * radius, y: middle.y + lamp.y * radius, z: middle.z + lamp.z * radius },
  };
});
const [HOME] = WORLDS;

/** Points on the path between two lights, or from the last one into the dark. */
export const pathBetween = (from: number, to: number, steps: number): Place[] =>
  Array.from({ length: steps + 1 }, (_, step) => inSpace(from + ((to - from) * step) / steps));

/** Close to the ground: so far from the middle of the planet, and so far from straight above it, in degrees. */
const ORBIT = { far: 1.25, tilt: 59 };
const ARRIVAL = { far: 1.3, tilt: 59.4 };

function above({ far, tilt }: typeof ORBIT, aside = 0): Place {
  const angle = (tilt * Math.PI) / 180;
  return {
    x: HOME.x + aside * HOME.radius,
    y: HOME.y - Math.sin(angle) * far * HOME.radius,
    z: HOME.z - Math.cos(angle) * far * HOME.radius,
  };
}

/** When a light goes on, its planet has just come into the picture: so big, and so far from the middle. In pixels. */
const APPEARS = { radius: 158, first: 104, aside: 430, last: 390 };

/** Where the camera has to be, and when. */
interface Key {
  at: number;
  place: Place;
}

function keyOf(index: number): Key {
  const world = WORLDS[index];
  const away = (LENS * world.radius) / (index === 0 ? APPEARS.first : APPEARS.radius);
  const { x, y } = inPicture(index);
  const long = Math.hypot(x, y) || 1;
  const aside = index === 0 ? 0 : between(APPEARS.aside, APPEARS.last, index / LAST);
  // The planet comes in from the side where it will stay.
  return {
    at: LIGHTS_AT[index],
    place: { x: world.x - ((x / long) * aside * away) / LENS, y: world.y - ((y / long) * aside * away) / LENS, z: world.z - away },
  };
}

/** How long the camera needs to come to rest after the last light. */
const SETTLES = 2.6;
/** It circles the first planet for this long before it leaves. */
const LEAVES_AT = LIGHTS_AT[0] - 3.1;
/** Even at rest, it drifts on a little. In units of space per second. */
const DRIFT = 0.16;

const KEYS: readonly Key[] = [
  { at: 0, place: above(ORBIT, -0.1) },
  { at: LEAVES_AT, place: above({ far: ORBIT.far + 0.035, tilt: ORBIT.tilt - 0.3 }, -0.03) },
  ...WORLDS.map((_, index) => keyOf(index)),
  { at: LIGHTS_AT[LAST] + SETTLES, place: { x: 0, y: 0, z: 0 } },
];

/**
 * The way is a thousand times longer at one end than at the other. So we do not count
 * units, we count how many times farther away it gets. That feels like one even movement.
 */
const NEAR = { home: 1.2, here: 7 };
const toSteps = (z: number): number => Math.log((DEPTH.first + NEAR.home - z) / (z + NEAR.here));
/** How many of these steps the camera is away from the first planet. It changes evenly, however far that is. */
export const stepsBack = ({ z }: Place): number => toSteps(z);
const fromSteps = (steps: number): number => {
  const e = Math.exp(steps);
  return (DEPTH.first + NEAR.home - e * NEAR.here) / (1 + e);
};

/** A smooth curve through points that never swings beyond them. */
function curveThrough(times: readonly number[], values: readonly number[]): (at: number) => number {
  const slopes = values.slice(1).map((value, i) => (value - values[i]) / (times[i + 1] - times[i]));
  const tangents = values.map((_, i) => {
    const [before, after] = [slopes[i - 1], slopes[i]];
    if (before === undefined || after === undefined || before * after <= 0) return 0;
    return (2 * before * after) / (before + after);
  });
  return (at) => {
    if (at <= times[0]) return values[0];
    const next = times.findIndex((time) => time > at);
    if (next === -1) return values[values.length - 1];
    const i = next - 1;
    const long = times[next] - times[i];
    const t = (at - times[i]) / long;
    const [t2, t3] = [t * t, t * t * t];
    return (
      (2 * t3 - 3 * t2 + 1) * values[i] +
      (t3 - 2 * t2 + t) * long * tangents[i] +
      (3 * t2 - 2 * t3) * values[next] +
      (t3 - t2) * long * tangents[next]
    );
  };
}

const TIMES = KEYS.map(({ at }) => at);
const stepsAt = curveThrough(TIMES, KEYS.map(({ place }) => toSteps(place.z)));
/** To the side, we count compared with the distance. So near planets and far ones get the same care. */
const sideAt = (pick: 'x' | 'y'): ((at: number) => number) =>
  curveThrough(TIMES, KEYS.map(({ place }) => (place[pick] - HOME[pick] * (place.z / HOME.z)) / (HOME.z - place.z + NEAR.home)));
const [xAt, yAt] = [sideAt('x'), sideAt('y')];

/** With less motion, nothing flies. There are four pictures, and a short darkness between them. */
const STILL_DARK = 0.7;
const STILL_CUTS = [LIGHTS_AT[0] - 0.5, RUSH_TO - 0.9] as const;

/** Where the camera is at this moment. */
export function cameraAt(age: number, isStill = false): Place {
  if (isStill) {
    if (age < STILL_CUTS[0]) return above(ORBIT);
    return age < STILL_CUTS[1] ? { x: 0, y: 0, z: 0 } : above(ARRIVAL);
  }
  const rest = LIGHTS_AT[LAST] + SETTLES;
  // It starts to drift before it has stopped, so there is no moment without any movement.
  const drift = -DRIFT * Math.max(0, age - rest) * ramp(age, rest, rest + 2);
  if (age < RUSH_FROM) {
    const z = fromSteps(stepsAt(age));
    const far = HOME.z - z + NEAR.home;
    return { x: (HOME.x * z) / HOME.z + xAt(age) * far, y: (HOME.y * z) / HOME.z + yAt(age) * far, z: z + drift };
  }
  const share = clamp01((age - RUSH_FROM) / (RUSH_TO - RUSH_FROM));
  // Slow at first, then very fast, and then it is caught softly.
  const eased = share * share * share * (share * (share * 6 - 15) + 10);
  const goal = above(ARRIVAL);
  const start = -DRIFT * (RUSH_FROM - rest);
  const z = fromSteps(between(toSteps(start), toSteps(goal.z), eased));
  // Straight at the light, and only at the end up into the sky above it.
  const late = ramp(eased, 0.55, 1);
  return {
    x: (HOME.x * z) / HOME.z + (goal.x - (HOME.x * goal.z) / HOME.z) * late,
    y: (HOME.y * z) / HOME.z + (goal.y - (HOME.y * goal.z) / HOME.z) * late,
    z,
  };
}

/** The star behind the first planet. */
const STAR = { far: 70, radius: 5.2 };
/** Where it stands when everything begins, in the picture. */
const EVENING: Point = { x: 772, y: 306 };
/** Much later, it rises again, right in the middle. In pixels, from top to bottom, and in seconds. */
const MORNING = { x: 640, from: 612, to: 506, seconds: 7.5 };

/** Where the star is, if it stands at this place in the picture of a camera that looks straight ahead. */
function starAt(camera: Place, { x, y }: Point): Place & { radius: number } {
  const [right, down] = [(x - MIDDLE.x) / LENS, (y - MIDDLE.y) / LENS];
  const long = Math.hypot(right, down, 1);
  return {
    x: camera.x + (right / long) * STAR.far,
    y: camera.y + (down / long) * STAR.far,
    z: camera.z + STAR.far / long,
    radius: STAR.radius,
  };
}

/** Forty years ago, it stood above the edge of the planet. Tonight, it comes up with the name of the game. */
export function sunAt(age: number): Place & { radius: number } {
  if (age < RUSH_FROM) return starAt(above(ORBIT, -0.1), EVENING);
  const passed = Math.max(0, age - TITLE_AT + 0.25);
  // Quick at first, so that the light really breaks through, and then very slow.
  const up = 1 - Math.exp(-passed / (MORNING.seconds / 4));
  return starAt(above(ARRIVAL), { x: MORNING.x, y: between(MORNING.from, MORNING.to, up) });
}

/** With less motion, how dark it is between two pictures. 0 is not at all. */
export function stillDark(age: number): number {
  return Math.max(0, ...STILL_CUTS.map((cut) => 1 - Math.abs(age - cut) / STILL_DARK));
}

/** A small turn of the camera, to the right and down, in radians. */
export interface Look {
  right: number;
  down: number;
}

/**
 * A way to ask whether a planet stands in front of something. Only planets that are big in the
 * picture count, because nothing can hide behind a dot.
 */
export function hiddenFrom(camera: Place, look: Look): (place: Point, z: number) => boolean {
  const discs = WORLDS.flatMap((world) => {
    const seen = seenFrom(camera, look, world);
    const radius = seen ? world.radius * seen.scale : 0;
    return seen && radius > 9 ? [{ x: seen.x, y: seen.y, z: world.z, radius }] : [];
  });
  return ({ x, y }, z) => discs.some((disc) => z > disc.z * 1.02 && Math.hypot(x - disc.x, y - disc.y) < disc.radius);
}

/** Where something is in the picture, and how big one unit is there. Undefined if it is behind the camera. */
export function seenFrom(camera: Place, look: Look, { x, y, z }: Place): (Point & { scale: number }) | undefined {
  const [dx, dy, dz] = [x - camera.x, y - camera.y, z - camera.z];
  const [cr, sr, cd, sd] = [Math.cos(look.right), Math.sin(look.right), Math.cos(look.down), Math.sin(look.down)];
  const side = dx * cr - dz * sr;
  const ahead = dx * sr + dz * cr;
  const below = dy * cd - ahead * sd;
  const deep = dy * sd + ahead * cd;
  if (deep <= 0.0001) return undefined;
  const scale = LENS / deep;
  return { x: MIDDLE.x + side * scale, y: MIDDLE.y + below * scale, scale };
}
