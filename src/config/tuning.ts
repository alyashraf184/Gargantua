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
  /** The same for a circle that closes or opens around something. */
  circleOutSeconds: 0.6,
  circleInSeconds: 0.85,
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

  /** Let go of the key early and the jump ends sooner. It never gets lower than this. */
  shortestJump: 60,
  /** Above that height, gravity then pulls this much harder until you fall. */
  shortJumpPull: 2.4,

  /** Touching down slower than this makes no sound. */
  softLanding: 60,

  bodyHalfWidth: 13,
  /** Little lips up to this high are walked over without jumping. */
  stepUp: 10,
  /** Going downhill, the feet stay on the ground for drops up to this deep. */
  stickDown: 12,

  /** The movement code runs this many times per second, on every computer. */
  ticksPerSecond: 120,
} as const;

/** Under water. The body floats, so gravity plays no role here. */
export const SWIM = {
  /** From here on the water carries you, measured from the surface down to your boots. */
  depth: 24,
  /** The same when you float with your head out of the water. */
  floatDepth: 30,
  /** You can jump out of the water if you are at most this much deeper than that. */
  leapReach: 14,
  /** Whoever keeps holding the key at the surface jumps out after this time. */
  leapsAfterSeconds: 0.25,
  /** Top speeds to the side, up and down. */
  across: 165,
  up: 160,
  down: 185,
  /** How quickly you get there, and how quickly the water stops you. */
  power: 620,
  drag: 420,
  /** Whoever falls in is fast. Every pixel per second adds this much to the drag. */
  dragPerSpeed: 5,
  /** This close to the surface, you rise to it by yourself. */
  risesFrom: 80,
  riseSpeed: 45,
  /** How high above the boots the helmet is. Below the surface, the suit lives on its tank. */
  helmet: 34,
} as const;

/** In thick air without any ground. The same rules as in water, but on wings. */
export const FLY = {
  across: 285,
  up: 245,
  down: 285,
  power: 900,
  drag: 420,
  dragPerSpeed: 4.6,
  /** Down where the air is too thick, it pushes you up this quickly. */
  riseSpeed: 90,
} as const;

/** How slippery each kind of ground is. 1 is normal, lower is slippier. */
export const GRIP = {
  twilight: { start: 1, stop: 1 },
  ice: { start: 0.75, stop: 0.24 },
  lava: { start: 0.8, stop: 1.2 },
  storm: { start: 0.95, stop: 0.8 },
  deep: { start: 0.8, stop: 0.32 },
  bare: { start: 1, stop: 1 },
  floes: { start: 0.9, stop: 0.6 },
  ash: { start: 0.9, stop: 1.1 },
  blue: { start: 1, stop: 1 },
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
  /** How long the scan key must be held for something new. Nothing can hurt you in that time. */
  seconds: 1.1,
  /** The same to read about something again. Longer, so that it does not happen by accident. */
  readSeconds: 0.9,
  /** How close you must stand, measured along the ground. */
  reach: 95,
  /** The same for height. A jump next to a target still counts as near. */
  reachUpAndDown: 170,
  /** How quickly the ring empties again if you let go early. */
  emptySeconds: 0.6,
  /** From this far away a target starts to react to you. */
  noticeDistance: 600,
  /** From this far away the music begins to hum along. */
  hintDistance: 420,
} as const;

/** The big stones that wake up and sing when you touch them. */
export const STONES = {
  /** How close to the edge of a stone counts as touching it. */
  reach: 16,
  /** In a sky without ground, this far above and below a stone counts as well. */
  reachInSky: 260,
  /** The light needs this long to climb from the foot of a stone to its top. */
  riseSeconds: 1.6,
  /** A stone that sings again glows brightly for about this long. */
  ringSeconds: 2.2,
  /** The sky answers this slowly once all stones of a planet are awake. */
  chorusSeconds: 6,
  /** In the dark of a big moment, everybody sees this much of that answer. */
  inTheDark: 0.75,
} as const;

/** What happens when you simply stop and look. */
export const REST = {
  /** This many seconds without touching anything. */
  afterSeconds: 9,
  /** How quickly the explorer settles down, and gets up again. Per second. */
  settleSpeed: 0.9,
  wakeSpeed: 7,
  /** The camera drifts this far up toward the sky, and a little closer. */
  lookUp: 46,
  zoom: 1.07,
} as const;

/** Tea at one of the camps that Lima left behind. */
export const TEA = {
  /** How close to the middle of the rug you must stand, and how long the key must be held. */
  reach: 74,
  holdSeconds: 0.55,
  /** Nobody can sit down from a ledge above it. */
  stepsUp: 24,
  /** The rug is this wide. The cushions lie this far from its middle, yours on the left. */
  width: 158,
  seat: 44,
  /** So close to the middle of a camp, nobody hunts you. */
  peace: 130,
  /** How quickly you get comfortable, and how quickly you are back on your feet. Per second. */
  settleSpeed: 2.6,
  riseSpeed: 7,
  /** Nobody gets up again by accident in the first moment. */
  staysSeconds: 1.1,
  /** What she forgot floats over to you after this time. */
  givesAfter: 2.6,
  givesAfterFirst: 5.6,
  /** One heart comes back every so many seconds, and the suit gets cozy this quickly. */
  heartEvery: 0.8,
  /** The camera comes a little closer. 1 is as close as in a quiet moment. */
  closer: 1.35,
} as const;

/** Short thoughts of the explorer at special places. */
export const THOUGHTS = {
  firstAfterSeconds: 7,
  /** At least this much quiet between two of them. */
  pauseSeconds: 14,
  /** How long one stays on the screen, plus a bit for every letter. */
  showSeconds: 2.6,
  showSecondsPerLetter: 0.055,
  /** A thought belongs to a place, so it does not wait long for its turn. */
  patience: 3,
} as const;

/** Stepping out onto a planet. The view comes down from the sky to the ship. */
export const ARRIVAL = {
  seconds: 2.4,
  /** How far above the ship the view begins, in pixels. */
  height: 520,
  /** How long the name of the planet stays. */
  nameSeconds: 3.4,
  /** The explorer climbs out of the ship this long before the view has arrived. */
  hatchBefore: 0.75,
} as const;

export const SHIP = {
  /** How close you must stand to climb in. */
  reach: 80,
  /** How long the scan key must be held for that. */
  boardSeconds: 0.8,
  /** The engine runs this long before the ship leaves the ground. */
  engineSeconds: 0.3,
  /** How quickly it climbs then, in pixels per second, every second. */
  liftOff: 620,
  /** You see this much of the start before the screen fades to the star map. */
  leaveSeconds: 1.1,
} as const;

export const CAMERA = {
  /** How quickly the view catches up with the player. Higher is snappier. */
  followX: 5,
  followY: 3.2,
  /** The same for a fall that is this much faster than the end of a normal jump. */
  followFall: 8,
  fastFall: 180,
  /** The view looks this far ahead in the walking direction. */
  lookAhead: 90,
  /** Where the feet sit on the screen, measured from the top. */
  feetLine: 470,
  /** While you swim, fly or bounce, the view shows this much more of what is below you. */
  belowSwimmer: 90,
  /** How hard a landing pushes the view down, and the spring that catches it. */
  dip: 330,
  dipSpring: 150,
  dipBrake: 17,
} as const;

/** The view steps back for the big moments. */
export const WIDE_VIEW = {
  /** How far, where you can see far across the land. With 0.3, you see 30% more. */
  vista: 0.26,
  /** And while the planets cross the star, or while it rains stars. */
  crossing: 0.34,
  shower: 0.2,
  /** Then it also looks up, by this many pixels. */
  lookUp: 84,
  /** An arrival begins with the whole landscape. */
  arrival: 0.42,
  /** How firmly it gets there. Higher is quicker. */
  opening: 1.5,
  closing: 1.9,
  hurry: 5,
} as const;

/** The big moments of the sky. They are rare, slow, and never a danger. All times are in seconds. */
export const SKY_SHOW = {
  /** If somebody has to run, the light comes back this quickly. */
  hurrySeconds: 1.6,
  /** It has to be calm for so long before something begins. */
  calmSeconds: 1.2,
  /** Another planet moves across the star. In real life this takes about half an hour. */
  crossing: { seconds: 31, fadeIn: 9, fadeOut: 6.5, darkness: 1, enters: 3, leaves: 27.5 },
  /** It rains stars, and between these two moments some of them are shards. */
  shower: { seconds: 28, fadeIn: 5, fadeOut: 6, darkness: 0.8, starts: 3.5, stops: 20 },
  /** The stones that are awake sing during a crossing, one after the other. */
  stones: { after: 11, every: 2.4 },
} as const;

/** The golden paths of Reality View. They are for looking around, so nothing here is fast. */
export const GLIDE = {
  /** A little slower than walking. */
  speed: 158,
  /** How softly it starts and stops. */
  power: 240,
  /** This much slower uphill, and faster downhill. */
  slope: 0.3,
  /** Whoever falls past a path at this distance lands on it. */
  catch: 16,
  /** Somebody who switches to Reality View right next to a path does not have to be so exact. */
  catchOnFlip: 54,
  flipSeconds: 0.12,
  /** So far from its end, a path can be stepped on from the ground. */
  endReach: 34,
  /** At the end, the feet step down by at most this much. */
  endStep: 18,
  /** Whoever keeps walking at an end that hangs in the air steps off after this time. */
  leanSeconds: 0.45,
  /** After a jump, the same path does not catch you again right away. */
  letsGoFor: 0.35,
} as const;

export const REALITY = {
  /** How long the wave takes to turn the whole view to wireframe. */
  revealSeconds: 0.6,
  /** Nobody can switch more often than this. So the picture never flickers. */
  pauseSeconds: 0.36,
  /** With reduced motion there is no wave, only a slow fade. */
  fadeSeconds: 0.8,
  backgroundColor: 0x05060d,
} as const;

export const STAR_MAP = {
  /** How wide the orbits are drawn. 1 AU is the distance from the Earth to the Sun. */
  pixelsPerAu: 3700,
  /** A system with very wide orbits is drawn smaller, so that it fits in this much space. */
  widestOrbit: 230,
  /** Empty space between a star's edge and where its orbits begin. */
  orbitGap: 30,
  /** Orbits are circles seen at a slant. 1 would be straight from above. */
  orbitTilt: 0.5,
  /** Where on its orbit the first planet of a system sits, in degrees. */
  firstPlanetAngle: 24,
  /** The space for a planet's name, and the smallest gap we like around it. */
  nameSize: { width: 108, height: 51 },
  nameGap: 4,
  /** The space above a planet for the sign that says where to go next. */
  signHeight: 43,

  /** Radius of a star as big as the Sun. Real sizes would not fit on one map. */
  sunSize: 44,
  /** Below 1, small stars are drawn bigger than they should be, so you can see them. */
  starSizePower: 0.34,
  /** Radius of a planet you can visit: a fixed part, plus a part for its real size. */
  planetBaseSize: 14,
  planetSizePerEarth: 12,
  /** A giant like Jupiter would cover everything else. */
  largestPlanet: 42,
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
  /** The last scan takes its time. */
  scanSeconds: 1.5,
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

  /** In the last seconds of the flight the sound fades to this level. */
  quietLevel: 0.05,
  hushSeconds: 17,

  /** How long the name is alone on the screen. */
  nameSeconds: 5,
  /** How long the ship of Lima needs to come over to yours. */
  meetSeconds: 3.4,
  /** Inside of her ship: the way through the door, and the way to your cushion. */
  enterSeconds: 2.4,
  sitSeconds: 1.5,
  /** One of her things finds its place on the shelf every so many seconds. */
  givesEvery: 0.62,
  /** Nobody is asked to go on before this long. You may stay as long as you like. */
  teaSeconds: 12,
  /** And then the view goes through the window. */
  leaveCabinSeconds: 4.2,
  /** How long the bent stars take to glide back to their true places. */
  revealSeconds: 7,
  /** How long that last picture is held. Nothing moves. */
  holdSeconds: 6.5,
  /** The pause in the middle of the closing line, and how long the whole line stays. */
  closingPauseSeconds: 2.4,
  closingSeconds: 5.5,
  /** How long the two ships need to fly away together. */
  leaveSeconds: 26,
} as const;

export const LANDING = {
  ticksPerSecond: 120,

  /** Pull at exactly Earth gravity. Far gentler than on foot, to leave time to think. */
  gravityAtOneG: 32,
  /** The engine pushes this much harder than the planet pulls. */
  thrustToGravity: 1.8,

  /** Height at the start. Heavier planets start higher, because you fall faster. */
  startHeight: 1300,
  startHeightPerG: 350,
  /** Above the start the way up gets slower and slower. A smaller number means a harder ceiling. */
  ceilingSoftness: 20,
  /**
   * A retry is a shorter version of the same trip: lower, closer and with less
   * drift. You are back in the interesting part right away, and it is never harder.
   */
  retryShare: 0.7,
  startFallSpeed: 35,
  /** The ship begins this far to the side of the landing lights. */
  startOffset: 230,
  /** Sideways speed at the start. It grows a little with every planet. */
  startDrift: 20,
  startDriftPerVisit: 7,
  startDriftMost: 45,

  /** Angles are in degrees, turning speeds in degrees per second. */
  mostTilt: 34,
  turnSpeed: 62,
  /** How quickly the ship starts and stops turning, per second. */
  turnResponse: 260,
  /** With no key held, the ship slowly turns itself upright. */
  uprightSpeed: 26,

  /** A landing is safe if all three stay under these limits. */
  safeFallSpeed: 56,
  safeDrift: 40,
  safeTilt: 15,
  /** Slower than this counts as a really soft landing. It only changes the praise. */
  softFallSpeed: 25,
  /** Below this height the game also warns about sliding and leaning. */
  closeHeight: 220,
  /** The speed gauge warns this long before it would be too late to brake. */
  warningSeconds: 1,

  /** The flat ground reaches this far to both sides of the lights. */
  flatHalfWidth: 430,
  /** Beyond it, a soft push leads the ship back. Pixels per second, every second. */
  sidePush: 60,
  /** Landing this close to the middle counts as "right between the lights". */
  lightsHalfWidth: 110,

  /** Only for the numbers on screen: how many pixels we call one meter. */
  pixelsPerMeter: 10,

  /** After a bump: how long you watch the ship hop before the card appears. */
  bumpCardSeconds: 0.55,
  /** A retry lifts the ship back into the sky in this time. Keep it below half a second. */
  retrySeconds: 0.4,
  /** This many bumps, and the autopilot offers to help. */
  bumpsBeforeOffer: 2,
  /** The autopilot flies at least this long before you can skip ahead. */
  skipAfterSeconds: 1.2,
  /** How long "You are down." stays before you step outside. */
  downSeconds: 1.8,
  /** You can skip it, but not in the first moment. Fingers may still be on the engine key. */
  savorSeconds: 0.9,

  camera: {
    zoomFar: 0.88,
    zoomNear: 1.12,
    /** The zoom starts to change this high above the ground. */
    approachHeight: 900,
    /** Where the ground sits on screen after landing. 0 is the top, 1 the bottom. */
    groundLine: 0.79,
    /** How far below the ship the view is centered, and how much more at high speed. */
    below: 95,
    lookDownMost: 90,
    /** 1 keeps the ship in the middle. Less leaves the landing lights in view. */
    sideways: 0.7,
  },
} as const;

/** The message after a scan. The game goes on behind it. */
export const DISCOVERY = {
  showSeconds: 4.5,
  /** It waits this long for a quiet moment. After that, it is only in the logbook. */
  patience: 20,
} as const;

/** The counters for discoveries and shards show up for a moment when they change. */
export const COUNTER_SECONDS = 3.5;

/** The big moment at the end of a mission. */
export const MISSION_DONE = {
  /** The reward is counted one by one, a moment after the title. */
  countAfterMs: 900,
  perShardMs: 110,
  showSeconds: 7,
} as const;

/** The last heart is gone. This long, you see what happened before the picture fades. */
export const LAST_MOMENT_SECONDS = 0.6;
