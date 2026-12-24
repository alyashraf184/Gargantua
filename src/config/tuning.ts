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

export const STAR_MAP = {
  /** How wide the orbits are drawn. 1 AU is the distance from the Earth to the Sun. */
  pixelsPerAu: 3500,
  /** A system with very wide orbits is drawn smaller, so that it fits in this much space. */
  widestOrbit: 230,
  /** Empty space between a star's edge and where its orbits begin. */
  orbitGap: 20,
  /** Orbits are circles seen at a slant. 1 would be straight from above. */
  orbitTilt: 0.42,
  /** Where on its orbit the first planet of a system sits, in degrees. */
  firstPlanetAngle: 24,
  /** The space for a planet's name, and the smallest gap we like around it. */
  nameSize: { width: 108, height: 51 },
  nameGap: 4,

  /** Radius of a star as big as the Sun. Real sizes would not fit on one map. */
  sunSize: 50,
  /** Below 1, small stars are drawn bigger than they should be, so you can see them. */
  starSizePower: 0.34,
  /** Radius of a planet you can visit: a fixed part, plus a part for its real size. */
  planetBaseSize: 14,
  planetSizePerEarth: 12,
  /** The same for the little dots of the planets you cannot visit. */
  dotBaseSize: 1.7,
  dotSizePerEarth: 1.7,

  /** Which part of the endless sky the map shows, and how fast it drifts by. */
  skyStart: { x: -1500, y: 900 },
  driftSpeed: 3,

  /** The part of the screen that is free of menus. The secret may hide in here. */
  sky: { left: 70, right: 1210, top: 96, bottom: 500 },
  /** Radius of the dark spot, and of the ring of bent starlight around it. */
  secretDarkRadius: 15,
  secretRingRadius: 31,
  /** How long the map stays calm before the secret shows itself. */
  secretDelaySeconds: 1.4,
  secretAppearSeconds: 3.4,
} as const;

export const ENDING = {
  /** Length of the calm flight. The brief asks for 60 to 90. */
  flightSeconds: 75,
  /** Radius of the dark circle when the flight starts and when it ends. */
  startDarkRadius: 9,
  endDarkRadius: 292,
  /** The bright ring of bent light is this many times wider than the dark circle. */
  ringRatio: 1.36,

  /** How far you can steer away from the middle, in pixels. */
  steerRoomX: 190,
  steerRoomY: 105,
  /** How quickly the ship answers. Low is slow and floaty. */
  steerRate: 1.5,
  /** In the last part of the flight the ship lines itself up again. */
  lineUpSeconds: 14,
  /** The far stars move this much less than the dark circle when you steer. */
  skyParallax: 0.3,

  /** With reduced motion the flight is this many still pictures instead. */
  stillPictures: 5,
  stillFadeSeconds: 3,

  /** The sound fades from normal to this level on the way in. */
  quietLevel: 0.05,

  /** How long the name is alone on the screen before the last scan is offered. */
  nameSeconds: 5,
  /** How long the bent stars take to glide back to their true places. */
  revealSeconds: 7,
  /** How long that last picture is held. Nothing moves. */
  holdSeconds: 6.5,
  /** The pause in the middle of the closing line, and how long the whole line stays. */
  closingPauseSeconds: 2.4,
  closingSeconds: 5.5,
} as const;
