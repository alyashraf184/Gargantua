/**
 * Every number of the flying levels: the ship, the rocks, and everything else
 * that comes toward you on the way to a planet.
 *
 * Units, unless a name says otherwise:
 *   distance = pixels, time = seconds, speed = pixels per second.
 */

export const FLIGHT = {
  ticksPerSecond: 120,
  /** How fast the ship travels at a pace of 1. The whole picture moves past it at this speed. */
  cruiseSpeed: 330,
  /** How fast it can get compared with that: at the left edge of its room, and at the right edge. */
  pace: { slowest: 0.78, fastest: 1.9 },
  /** At full speed, the view is this far ahead of the ship, so that there is still time to steer. */
  looksAhead: 250,
  /** It brakes while a flare comes closer, so that there is time to hide. */
  flareSpeed: 120,
  /** How quickly the speed changes. More is quicker. */
  throttle: 2.2,
  /** Where the ship may be on the screen. */
  room: { left: 90, right: 880, top: 120, bottom: 600 },
  startX: 300,
  /** The fastest it moves across the screen while a key is held. */
  steerSpeed: 350,
  /** How quickly it follows the keys. More is quicker. */
  response: 6.5,
  /** Reality View needs more energy at this speed than on foot. */
  realityPerSecond: 25,
  /** How close you must be to pick up a shard. */
  shardReach: 46,
} as const;

/** The ship, when it touches something. It is a pill that lies on its side. */
export const HULL = {
  /** How many hits it takes without any upgrade. */
  plates: 4,
  halfLength: 18,
  radius: 13,
  /** A hit throws it to the side, and for a moment the keys do nothing. */
  knockSpeed: 240,
  dazedSeconds: 0.2,
  /** A pulse of the ship reaches this many times as far as one of the suit. */
  pulseReach: 1.4,
} as const;

export const ROCKS = {
  /** Smallest and largest radius of every size. */
  small: [13, 18],
  medium: [25, 35],
  large: [46, 62],
  giant: [100, 122],
  /** Only this share of the radius really hurts, so that a close call stays one. */
  hitShare: 0.86,
  /** A pulse pushes medium rocks away this fast. */
  pushSpeed: 300,
  /** How quickly a pushed rock gets slower. More is quicker. */
  pushFriction: 1.6,
} as const;

/** A rock that goes by very closely is worth a little energy. */
export const NEAR_MISS = {
  /** It counts if the gap to the part that hurts was smaller than this. */
  gap: 22,
  /** Much less than what a pulse costs. */
  energy: 6,
  /** The next one has to wait this long, so nobody gets rich in a tunnel. */
  pauseSeconds: 1.2,
} as const;

/** It announces itself with a line across the screen, and then it is quick. */
export const COMET = {
  warningSeconds: 1.4,
  /** The line follows the ship for this long. After that, move away! */
  aimSeconds: 0.95,
  speed: 940,
  radius: 17,
} as const;

/** A friendly blob that loves the warm engine a bit too much. */
export const JELLY = {
  radius: 23,
  /** It swims along with the ship at this share of its speed. */
  swimsAlong: 0.36,
  followSpeed: 58,
  /** After a pulse it is happy and floats away. */
  leaveSpeed: 150,
} as const;

/** The star bursts, and only the shade of a giant rock helps. */
export const FLIGHT_FLARE = {
  warningSeconds: 4.2,
  hereSeconds: 1.2,
  /** Where the giants are on the screen at the moment when it starts to burn. */
  giantX: 900,
  /** The shade is this much narrower than the rock. */
  shadeShare: 0.8,
} as const;

/** The moments between flying: a crash, another try, and the arrival. */
export const FLIGHT_MOMENTS = {
  /** The ship tumbles this long before it is brought back. */
  crashSeconds: 1.2,
  /** After this many crashes, the autopilot offers to take over. */
  crashesBeforeOffer: 2,
  /** The planet right ahead stays on the screen for this long. */
  arrivalSeconds: 6.6,
  /** Nobody can skip the first part of that moment by accident. */
  savorSeconds: 2,
} as const;

/** After a break, the flight starts slowly, so that the fingers find the keys again. */
export const SOFT_START = {
  /** The share of the usual speed at the first moment. */
  slowest: 0.35,
  /** After this many seconds of the flight, everything is as quick as before. */
  seconds: 1.2,
} as const;
