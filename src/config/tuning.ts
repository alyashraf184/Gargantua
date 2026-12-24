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
