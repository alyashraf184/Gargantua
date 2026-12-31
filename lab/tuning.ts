/** Every number that changes how the flip test feels. All lengths are in pixels, and all times in seconds. */

export const TICK = 1 / 120;

export const BODY = { half: 13, height: 44 } as const;

export const RUN = {
  speed: 410,
  /** How quickly the legs get there, and how quickly they stop. */
  speedUp: 3800,
  brake: 3600,
  /** The same in the air. */
  airSpeedUp: 2600,
  airBrake: 700,
  /** Whoever is faster than their own legs, because of an orbit or a dash, only slows down like this. */
  easeOff: { ground: 420, air: 160 },
} as const;

export const JUMP = {
  speed: 760,
  /** Going up is slower than coming down. So a jump feels light, but never floaty. */
  gravityUp: 1900,
  gravityDown: 2600,
  fastestFall: 1000,
  /** Letting go of the key early makes a small jump. */
  cut: 0.45,
  /** A jump still counts this long after the last step. */
  coyote: 0.1,
  /** And it is remembered this long before the feet touch the ground. */
  early: 0.13,
} as const;

/** Whose hands reach the edge of a cliff swings over it, and keeps on running. */
export const EDGE = { reach: 52, over: 8, keeps: 0.9 } as const;

/** On the ground it needs a longer pause. Hammering the key must not be the fastest way to run. */
export const DASH = { speed: 880, seconds: 0.14, keeps: 0.6, pause: 0.7, early: 0.1 } as const;

export const FLIP = {
  /**
   * Two flips need at least this much time between them. So there are never more than three
   * there-and-back changes in a second, and nobody can make the picture flicker.
   */
  pause: 0.17,
  /** A key that comes too early is remembered this long. */
  early: 0.15,
  /** The new world spreads out from you in this time. The ground changes at once. */
  wave: 0.2,
} as const;

/**
 * A flip in the very last moment before a wall, the light or a moth gives a push. So it is fine
 * to flip early, but it is faster to be brave.
 */
export const CLOSE = { seconds: 0.15, slowest: 250, push: 190, fastest: 1100 } as const;

export const RAIL = {
  /** From this far away, the feet snap onto a line. */
  grab: 22,
  /** Flipping to the truth close to a line is enough. It pulls you in. */
  grabOnFlip: 76,
  /** Downhill makes you faster. */
  pull: 1200,
  slowest: 540,
  boost: 1500,
  fastest: 1000,
  jump: 600,
  /** After a jump, the same line does not catch you again right away. */
  lock: 0.28,
} as const;

/** On an ellipse, you are fastest where you are closest to the star. Real planets do exactly the same. */
export const ORBIT = { speed: 560, slowest: 0.14, response: 4200 } as const;

export const THEORY = { holds: 0.85, gone: 2.2 } as const;
export const JELLY = { radius: 36, throws: 1080 } as const;
export const MOTH = { radius: 19 } as const;
export const STAR = { reach: 40 } as const;
/** Whoever is this far below everything has fallen. Nobody has to wait for the ground. */
export const LOST_BELOW = 230;
/** The next try begins almost at once. */
export const LOST_SECONDS = 0.38;
