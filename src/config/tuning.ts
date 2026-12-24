/**
 * Every number you might want to tweak lives in this one file.
 *
 * Units, unless a name says otherwise:
 *   distance = pixels, time = seconds, speed = pixels per second.
 */

/** The size the game is drawn at. The browser then scales it to fit the window. */
export const VIEW = { width: 1280, height: 720 } as const;

export const SCENE_FADE = {
  /** How long the screen takes to go dark, and to come back, between scenes. */
  outSeconds: 0.35,
  inSeconds: 0.5,
} as const;

export const TRAVEL = {
  /** Length of the flight between the star map and a planet. Any key skips it. */
  seconds: 4,
} as const;

export const MOVE = {
  /** The pull at exactly Earth gravity, in pixels per second, every second. */
  gravityAtOneG: 900,
  /** Same push from your legs everywhere. Only gravity changes the jump. */
  takeoffSpeed: 480,

  walkSpeedAtOneG: 210,
  /** Below zero means heavier planets slow you down a little. */
  walkSpeedGravityPower: -0.2,
  /** Pixels per second gained every second when you start walking. */
  acceleration: 1700,
  /** Pixels per second lost every second when you let go. */
  braking: 2100,
  /** The same two numbers while in the air, where there is less to push on. */
  airAcceleration: 1000,
  airBraking: 600,

  /** You can still jump this long after walking off an edge. */
  coyoteSeconds: 0.1,
  /** A jump pressed this long before landing still counts. */
  jumpBufferSeconds: 0.1,

  /** Touching down slower than this makes no sound. */
  softLanding: 60,

  bodyHalfWidth: 13,
  bodyHeight: 62,
  /** Little lips up to this high are walked over without jumping. */
  stepUp: 10,
  /** Going downhill, the feet stay on the ground for drops up to this deep. */
  stickDown: 12,

  /** The movement code runs this many times per second, on every computer. */
  ticksPerSecond: 120,
} as const;

/** How slippery each kind of ground is. 1 is normal, lower is slippier. */
export const GRIP = {
  twilight: { start: 1, stop: 1 },
  ice: { start: 0.75, stop: 0.24 },
  lava: { start: 0.8, stop: 1.2 },
} as const;

export const COMFORT = {
  /** The suit always recovers this close to the ship. */
  shipSafeRadius: 170,
  /** Standing in lava empties a full meter in this many seconds. */
  poolSeconds: 2.5,
  /** Below this level the suit gives a soft warning. */
  warnBelow: 0.35,
} as const;

export const SCAN = {
  /** How long the scan key must be held. */
  seconds: 1.5,
  /** How close you must stand, measured along the ground. */
  reach: 95,
  /** The same for height. A jump next to a target still counts as near. */
  reachUpAndDown: 170,
  /** How quickly the ring empties again if you let go early. */
  emptySeconds: 0.6,
  /** From this far away a target starts to react to you. */
  noticeDistance: 600,
} as const;

export const SHIP = {
  /** How close you must stand to climb in. */
  reach: 80,
  /** How long the scan key must be held for that. */
  boardSeconds: 0.8,
} as const;

export const CAMERA = {
  /** How quickly the view catches up with the player. Higher is snappier. */
  followX: 5,
  followY: 3.2,
  /** The view looks this far ahead in the walking direction. */
  lookAhead: 90,
  /** Where the feet sit on the screen, measured from the top. */
  feetLine: 470,
} as const;

export const REALITY = {
  /** How long the wave takes to turn the whole view to wireframe. */
  revealSeconds: 1.3,
  /** With reduced motion there is no wave, only a slow fade. */
  fadeSeconds: 0.8,
  backgroundColor: 0x05060d,
} as const;
