/**
 * The whole game thinks in a picture of 1280 by 720 pixels. On a bigger screen that
 * picture would have to be stretched, which makes it blurry. So we paint it with
 * more dots there. The "sharpness" says how many dots each of our pixels gets, side
 * by side: 1 is a small screen, 2 is a large one.
 */

/** More dots look better, but they also cost memory and time. This is enough for most screens. */
const SHARPEST = 2;
/** Whole quarters only, so that our pixels and the dots line up every few steps. */
const STEPS = 4;

export interface ScreenSize {
  width: number;
  height: number;
  /** Windows can show everything larger. Then one pixel of a web page covers several dots. */
  dotsPerPixel: number;
}

export function sharpnessFor(screen: ScreenSize, picture: { width: number; height: number }): number {
  const room = Math.min(screen.width / picture.width, screen.height / picture.height);
  const wanted = Math.round(room * screen.dotsPerPixel * STEPS) / STEPS;
  // Written this way around, an unknown screen size also ends up as 1.
  return wanted > 1 ? Math.min(SHARPEST, wanted) : 1;
}

/** Slower than this does not look smooth any more. */
const SLOW_FRAME = 1 / 45;
/** It looks at this many frames before it decides anything. */
const FRAMES = 180;

/** Notices when a computer cannot keep up, so that the game can use fewer dots. */
export class PaceWatch {
  private seen = 0;
  private slow = 0;
  private verdict = false;

  /** True once most frames took too long for a while. It never changes back. */
  get isTooSlow(): boolean {
    return this.verdict;
  }

  /** @param seconds how long one frame took. */
  add(seconds: number): void {
    this.seen++;
    if (seconds > SLOW_FRAME) this.slow++;
    if (this.seen < FRAMES) return;
    if (this.slow > FRAMES / 2) this.verdict = true;
    this.seen = 0;
    this.slow = 0;
  }
}
