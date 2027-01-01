/**
 * Every number of the dangerous part of the game: hearts, energy, creatures and
 * missions. The calm part has its own file, tuning.ts.
 *
 * Units, unless a name says otherwise:
 *   distance = pixels, time = seconds, speed = pixels per second.
 */

export const HEARTS = {
  /** How many you have without any upgrade. */
  atStart: 5,
  /** After a hit nothing can hurt you for this long. */
  safeSeconds: 1.4,
  /** A hit throws you back a little, and for a moment the keys do nothing. */
  knockSpeed: 250,
  knockUp: 230,
  dazedSeconds: 0.22,
  /** Nothing hurts for this long after Reality View goes off. */
  graceSeconds: 0.45,
  /** The same after a window was closed, and after waking up at a checkpoint. */
  resumeSeconds: 1.6,
  restartSeconds: 2.5,
  /** Creatures wait this long for somebody who wakes up and reads first. */
  wakingSeconds: 8,
  /** Next to the ship or a singing stone, one heart comes back in this time. */
  healSeconds: 0.7,
} as const;

export const ENERGY = {
  full: 100,
  /** It comes back by itself, but only after a short break. */
  perSecond: 11,
  breakSeconds: 0.7,
  /** Next to the ship or a singing stone that is awake it comes back quickly. */
  perSecondAtRest: 70,
  /** What Reality View costs for every second. */
  realityPerSecond: 11,
  /** Reality View needs at least this much to start. */
  realityStart: 12,
  /** One pulse. */
  pulse: 24,
} as const;

/** The flash of light from the suit. It stuns creatures and never hurts them. */
export const PULSE = {
  reach: 175,
  stunSeconds: 4,
  /** The next one has to wait this long. */
  pauseSeconds: 0.45,
} as const;

/** What the upgrades from the workshop change. */
export const GEAR = {
  /** The bigger battery holds this many times as much. */
  battery: 1.5,
  strongPulse: { reach: 245, stunSeconds: 6 },
  /** With the heat shield, the suit takes this many times as long to get hot. */
  heatShield: 2,
  /** With the bigger tank, the air lasts this many times as long. */
  airTank: 1.6,
  /** This many more plates for the ship. */
  shipArmor: 2,
} as const;

/** The jetpack. It feels the same on every planet, because it fights gravity first. */
export const JET = {
  /** The fastest it goes up. */
  speed: 215,
  /** How quickly it gets there, on top of what gravity takes away. */
  power: 1050,
  energyPerSecond: 42,
  /** It needs at least this much energy to light up. */
  start: 6,
  /** Nobody is carried higher than this. Zero is the top of the picture. */
  ceiling: 120,
} as const;

/** How big things are when they touch each other. */
export const BODY = {
  height: 44,
  halfWidth: 10,
} as const;

/**
 * A dandelion on two feet. Everything about it is slow on purpose: from the moment when it opens its
 * eyes until it hurts, there are more than three seconds, and you walk three times as fast.
 */
export const WISHLING = {
  /** Radius of its head, and how high the middle of it is. */
  size: 22,
  height: 50,
  /** It hears steps from this far away. */
  notices: 205,
  wakingSeconds: 1.6,
  speed: 58,
  /** It is not very good at this, so it soon gives up. */
  givesUpBeyond: 330,
  givesUpAfter: 7,
  /** This close, it takes a deep breath. */
  swellsWithin: 74,
  swellSeconds: 1.5,
  /** So far fly the seeds, and only in this moment they hurt. */
  burstReach: 80,
  burstSeconds: 0.14,
  baldSeconds: 3,
  settleSeconds: 0.7,
  /** Then it leaves you alone for a while. */
  calmSeconds: 5,
  /** All seeds grow back in this time. A pulse needs at least this many of them. */
  regrowSeconds: 7,
  enoughFluff: 0.6,
  /** After a pulse, the seeds hang in the air for at least this long. */
  seedsFor: 5,
} as const;

/** Whoever catches one of its seeds floats away with it. It feels the same on every planet. */
export const SEED = {
  seconds: 4.8,
  /** First it goes up, and then slowly down. */
  risesFor: 1.35,
  up: 118,
  sinks: 44,
  across: 190,
  /** Without any key, it drifts along a little. */
  drifts: 36,
  /** How quickly it speeds up and turns around. */
  power: 460,
  /** Nobody lets go by accident in the first moment. Jumping off is a small hop, and then your hands need a moment. */
  holdsFor: 0.35,
  nextAfter: 0.5,
  hopSpeed: 300,
  /** Where the seeds are, compared with the wishling: to both sides, and above the ground. */
  reach: 84,
  lowest: 26,
  highest: 250,
} as const;

/** A dizzy moth wakes up below you and carries you for a while. */
export const RIDE = {
  seconds: 3.6,
  across: 265,
  up: 105,
  /** How quickly it speeds up and turns around. */
  power: 720,
  /** In the last moments it gets tired and sinks. */
  tiredSeconds: 0.8,
  sinks: 45,
  /** Jumping off its back. */
  hopSpeed: 420,
  reach: 34,
  /** The middle of the moth is this far below your boots. */
  sitsAbove: 9,
  /** It never flies lower than this with somebody on its back. */
  aboveGround: 34,
  /** Afterwards it needs a rest. */
  calmSeconds: 5,
} as const;

/** It loves the light of your helmet and swoops down to get it. */
export const MOTH = {
  size: 19,
  notices: { across: 370, down: 420 },
  /** It glows and holds still for this long before it dives. */
  aimSeconds: 0.85,
  diveSpeed: 330,
  shortestDive: 1.15,
  returnSpeed: 130,
  calmSeconds: 1.8,
  fallGravity: 700,
  /** Where there is no ground, it only sinks this far. */
  sinks: 46,
} as const;

/** It rolls up and slides along the ground like a curling stone. */
export const SKATER = {
  size: 19,
  notices: { across: 430, upAndDown: 90 },
  strollSpeed: 26,
  /** It scrapes the ground with its foot for this long. */
  aimSeconds: 0.85,
  slideSpeed: 400,
  /** How quickly it gets slower. */
  friction: 170,
  /** Below this speed it only bumps into you. */
  harmlessBelow: 90,
  tiredSeconds: 1.6,
  calmSeconds: 1.8,
} as const;

/** It lives in lava and jumps out like a fish. */
export const LEAPER = {
  size: 17,
  notices: 330,
  warningSeconds: 0.75,
  leapSpeed: 560,
  gravity: 980,
  calmSeconds: 1.5,
} as const;

/** The big creature of a star system. */
export const GUARDIAN = {
  halfWidth: 66,
  height: 96,
  /** It wakes up if you come this close, but only when its time has come. */
  notices: 430,
  wakeSeconds: 2,
  /** Between two moves. */
  pauseSeconds: 0.75,
  /** It waits for you if you are farther away from its place than this. */
  patience: 40,

  crouchSeconds: 0.75,
  leapSeconds: 0.95,
  leapHeight: 210,
  waveSpeed: 270,
  waveLength: 420,
  waveWidth: 34,
  waveHeight: 24,

  sinkSeconds: 0.7,
  digSpeed: 235,
  shortestDig: 0.8,
  longestDig: 2.6,
  shakeSeconds: 0.85,
  burstSeconds: 0.9,

  /** It only roars at first. Then rocks fall until the time is over. */
  roarSeconds: 0.8,
  rainSeconds: 4,
  /** Rocks fall this many times as often as in an ordinary escape. */
  rainPace: 2.6,

  aimSeconds: 0.95,
  chargeSpeed: 430,
  chargeHeight: 50,

  /** It glides to the end of its place first, and a trail of lights shows where it will fly. */
  gatherSeconds: 2,
  swoopSeconds: 1.5,
  /** How far its belly is above the ground, and how thick it is. */
  swoopLow: 8,
  swoopHigh: 150,
  swoopThickness: 46,
  /** Afterwards it comes down to the ground this quickly. */
  settleSpeed: 320,

  /** It follows you up and down, and holds still for a moment before it shoots. */
  stalkSeconds: 1.75,
  stalkSpeed: 240,
  lockSeconds: 0.6,
  dashSpeed: 1050,
  /** Its body behind the head, and half of how thick it is. */
  dashLength: 330,
  dashThickness: 30,

  /** Now a pulse helps. */
  dizzySeconds: 4,
  startleSeconds: 1.3,
} as const;

/** Thin platforms of ice or crust. */
export const BRITTLE = {
  /** They hold for this long after the first step on them. */
  holdSeconds: 1.15,
  goneSeconds: 3.2,
} as const;

/** Ice floes that drift. */
export const FLOES = {
  /** They stay this long at both ends of their way. */
  restSeconds: 2.3,
  driftSeconds: 2.6,
} as const;

/** Fountains that throw you into the air. */
export const GEYSER = {
  bubbleSeconds: 1.4,
  spraySeconds: 1.3,
  /** How close to the middle you must stand, and how close to the mouth. */
  reach: 34,
  mouth: 60,
} as const;

export const LAVA = {
  /** Boots may dip in this deep. */
  wading: 6,
  /** It throws you up this quickly. */
  throwSpeed: 440,
  /** After an escape, the flood sinks, down to a depth where nobody can see it. */
  sinkSpeed: 170,
  deepest: 2000,
} as const;

/** Bursts of light from the star. Only shadow helps. */
export const FLARE = {
  warningSeconds: 4.5,
  hereSeconds: 2.2,
  quietAfterRestart: 16,
  /** You are safe if this much of your body is in the shadow, seen from the feet. */
  coveredHeight: 30,
  /** Shadows narrower than this are too small to hide in. */
  narrowestShadow: 44,
  /** The stone shelves are about this thick, and light does not go through them. */
  ledgeThickness: 42,
} as const;

/** Below a roof of stone you are safe up to this height above the ground. */
export const ROOF_HEIGHT = 100;

/** Small rocks that fall from the sky. A mark on the ground shows where. */
export const SKYFALL = {
  every: [1.1, 2.1],
  warningSeconds: 1.05,
  /** How long the rock is visible before it hits. */
  fallSeconds: 0.5,
  /** They aim at the place where you will be, plus or minus this much. */
  spread: 120,
  reach: 30,
  /** Where stones fall all day long, there are this many times as many as in an escape. */
  drizzle: 0.5,
} as const;

/** A volcano that erupts again and again. */
export const ERUPTION = {
  /** The ground rumbles, and the chimneys begin to blow. */
  warningSeconds: 4.5,
  hereSeconds: 6.5,
  quietAfterRestart: 11,
  /** Lava bombs fall this many times as often as rocks in an escape. */
  pace: 2,
} as const;

/** A storm that blows long lines of glass through a sky without ground. */
export const GLASS = {
  warningSeconds: 3.6,
  hereSeconds: 6.5,
  quietAfterRestart: 9,
  /** The wind needs this long to get strong, and to calm down. */
  swellSeconds: 0.9,
  /** Seconds between two lines. */
  every: [0.55, 1],
  /** A thin light shows where the next line will fly. */
  signSeconds: 1,
  speed: 1900,
  /** From the first grain to the last one. */
  length: 260,
  /** How far away from the middle of a line it still hurts. */
  thickness: 14,
  /** It aims at where you will be, plus or minus this much. */
  spread: 90,
  /** How much it thinks ahead. 1 would be perfect. */
  leads: 0.5,
  /** Lines begin and end this far away, outside of the picture. */
  view: 780,
  /** Behind something big, you are safe up to this far away from it. */
  lee: 420,
  /** Compared with an ordinary storm: in an escape, and when a guardian makes the glass fly. */
  chasePace: 0.75,
  guardianPace: 1.15,
} as const;

export const WIND = {
  /** This much of the push is always there. The rest comes in gusts. */
  steady: 0.45,
  /** Gusts come this much more often than in the calm game. */
  quicker: 1.6,
  /** Boots on the ground hold you better than thin air. */
  onGround: 0.55,
  /** The scarf flies as far as it can in a wind like this. */
  strong: 90,
} as const;

/** Columns of rising air. */
export const UPDRAFT = {
  /** The fastest it carries somebody up. */
  speed: 250,
  /** How quickly it takes hold of a body, whatever gravity says. */
  power: 1250,
  /** Over this distance below its top it gets weaker and weaker. */
  fades: 110,
  /** From this far away, a hint tells you about it. */
  near: 130,
} as const;

/** A strong gust that comes again and again. */
export const STORM = {
  warningSeconds: 3,
  hereSeconds: 5,
  quietAfterRestart: 7,
  /** It needs this long to reach its full strength, and to go away. */
  swellSeconds: 0.4,
} as const;

/** A round, spiky creature that lets the storm roll it along. */
export const TUMBLER = {
  size: 20,
  /** It needs this long to roll itself up. */
  curlSeconds: 0.7,
  /** Much faster than somebody in the air. So whoever jumps up lands behind it. */
  rollSpeed: 430,
  /** How quickly the storm gets it rolling, and how quickly it stops. */
  power: 640,
  harmlessBelow: 90,
  /** The way back home. */
  trotSpeed: 90,
} as const;

/** A jelly with a light inside. It floats up and down in the water. */
export const LANTERN = {
  size: 21,
  sinkSpeed: 44,
  /** On average. Every stroke pushes it up a bit. */
  riseSpeed: 78,
  strokesPerSecond: 0.75,
  /** It swings this far from side to side. */
  sway: 14,
  swayPace: 0.8,
} as const;

/** It lives in a hole and shoots out when somebody swims past. */
export const EEL = {
  size: 17,
  notices: { across: 290, upAndDown: 130 },
  warningSeconds: 0.8,
  lungeSpeed: 540,
  reach: 250,
  returnSpeed: 120,
  /** About 35 degrees, up or down. */
  widestAim: 0.6,
  calmSeconds: 1.8,
} as const;

/** A friendly giant with a hat that gives shade. */
export const PARASOL = {
  /** From the ground to the middle of its hat. */
  height: 178,
  /** How wide the hat is, and so is its shade. */
  hat: 236,
  /** A pulse reaches the hat from this far away. */
  size: 46,
  speed: 52,
  /** It stands still this long before it turns around. */
  restSeconds: 2.6,
  /** It opens or closes its hat in this time. Open this far, it gives shade. */
  foldSeconds: 0.4,
  shadeFrom: 0.6,
} as const;

/** The sail that makes a shadow for an escape. */
export const SAIL = {
  /** Before it starts to move, there is a moment to look at it. */
  startSeconds: 2.4,
  /** It hurries a bit for the quick ones and slows down for the others, by this share. */
  eagerness: 0.3,
  /** The end of its shadow never gets farther ahead of you than this. */
  waitsAt: 150,
} as const;

/** A wall of frost or ash that comes after you. */
export const CHASE = {
  /** At this distance it moves at its usual speed. Closer it is slower, farther away faster. */
  distance: 420,
  slowest: 0.75,
  fastest: 1.6,
} as const;

/** Crystals to collect. */
export const SHARDS = {
  reach: 40,
  /** How far one floats above the ground. */
  height: 34,
} as const;

/** Shards that fall out of the sky while it rains stars. */
export const METEORS = {
  /** How long one is on its way, and how fast that is, in pixels per second. */
  fallSeconds: 2.3,
  speedX: -170,
  speedY: 310,
  /** Seconds between two of them. */
  every: [1.5, 2.3],
  /** They come down this far from the explorer. */
  away: [70, 290],
  /** Somebody who runs is this many seconds farther when it lands. */
  looksAhead: 1.1,
  /** Then it lies there this high above the ground, and glows for a while. */
  rests: 30,
  glowSeconds: 4.5,
  reach: 50,
  edge: 130,
  /** So many of them are real shards on every planet. After that, every third one helps you rest. */
  prizes: 5,
  mendsEvery: 3,
  /** With this many, the last note of the ladder is reached. */
  highest: 8,
} as const;

export const MISSION = {
  /** How close you must be to pick something up, and to use a machine. */
  itemReach: 42,
  useReach: 64,
  arriveReach: 90,
  /** A bell that hangs up high is this tall, so nobody can jump past it. */
  bellHeight: 90,
} as const;

/** In adventure mode, an empty comfort meter does not end the walk. It hurts. */
export const EXPOSURE = {
  secondsPerHeart: 2.6,
} as const;
