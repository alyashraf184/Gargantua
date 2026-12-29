/**
 * The whole game thinks in a picture of 1280 by 720 pixels. On a bigger screen that
 * picture would have to be stretched, which makes it blurry. So we paint it with
 * more dots there. The "sharpness" says how many dots each of our pixels gets, side
 * by side: 1 is a small screen, 2 is a large one.
 */

/** More dots look better, but they also cost memory and time. This is enough for most screens. */
const SHARPEST = 2;
/** The same for a computer with little memory. Below this many gigabytes, twice the dots are too heavy. */
const SHARPEST_WITH_LITTLE_MEMORY = 1.5;
const ENOUGH_MEMORY = 8;
/** Whole quarters only, so that our pixels and the dots line up every few steps. */
const STEPS = 4;

export interface ScreenSize {
  width: number;
  height: number;
  /** Windows can show everything larger. Then one pixel of a web page covers several dots. */
  dotsPerPixel: number;
  /** Memory of the computer in gigabytes. Not every browser tells. */
  memory?: number;
}

export function sharpnessFor(screen: ScreenSize, picture: { width: number; height: number }): number {
  const room = Math.min(screen.width / picture.width, screen.height / picture.height);
  const wanted = Math.round(room * screen.dotsPerPixel * STEPS) / STEPS;
  const { memory = ENOUGH_MEMORY } = screen;
  const sharpest = memory < ENOUGH_MEMORY ? SHARPEST_WITH_LITTLE_MEMORY : SHARPEST;
  // Written this way around, an unknown screen size also ends up as 1.
  return wanted > 1 ? Math.min(sharpest, wanted) : 1;
}

/** Slower than this does not look smooth any more. */
const SLOW_FRAME = 1 / 45;
/** It looks at this many frames before it decides anything... */
const FRAMES = 180;
/** ...or at this many seconds. The slowest computers need the help first, and 180 frames take them a minute. */
const SECONDS = 3;
/** One long frame is only a scene being painted, so it counts as no more than this. */
const LONGEST_FRAME = 0.25;

/** Notices when a computer cannot keep up, so that the game can use fewer dots. */
export class PaceWatch {
  private seen = 0;
  private slow = 0;
  private passed = 0;
  private verdict = false;

  /** True once most frames took too long for a while. It never changes back. */
  get isTooSlow(): boolean {
    return this.verdict;
  }

  /** @param seconds how long one frame took. */
  add(seconds: number): void {
    this.seen++;
    if (seconds > SLOW_FRAME) this.slow++;
    this.passed += Math.min(seconds, LONGEST_FRAME);
    if (this.seen < FRAMES && this.passed < SECONDS) return;
    if (this.slow > this.seen / 2) this.verdict = true;
    this.seen = 0;
    this.slow = 0;
    this.passed = 0;
  }
}
