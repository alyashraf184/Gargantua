/**
 * The shapes of our own alphabet, drawn with single thin lines.
 *
 * Every letter stands on a grid that is 100 high: y = 0 is the top of a capital
 * letter and y = 100 is the line it stands on. The small gaps are on purpose.
 * They make the letters look cut by hand, like a stencil.
 *
 * The drawing commands are standard SVG: M = lift the pen and move, L = line,
 * H and V = straight across and straight down, A = part of a circle, C = curve.
 */

interface Letter {
  width: number;
  path: string;
  /**
   * How much closer the neighbors on the left and right may come. Letters with
   * open corners, such as A and T, would look lonely without this.
   */
  trim?: readonly [left: number, right: number];
}

export const CAPITALS: Readonly<Record<string, Letter>> = {
  A: { width: 84, trim: [9, 9], path: 'M0 100L42 0L84 100M32 68H70.6' },
  B: { width: 62, trim: [0, 3], path: 'M0 0V100H35A27 27 0 0 0 35 46H17M35 46A23 23 0 0 0 33 0H17' },
  C: { width: 86, trim: [4, 6], path: 'M85.4 14.6A50 50 0 1 0 85.4 85.4' },
  D: { width: 82, trim: [0, 4], path: 'M0 0V100H32A50 50 0 0 0 32 0H17' },
  E: { width: 56, trim: [0, 5], path: 'M56 0H0V100H56M17 49H48' },
  F: { width: 54, trim: [0, 9], path: 'M54 0H0V100M17 49H46' },
  G: { width: 98, trim: [4, 2], path: 'M85.4 14.6A50 50 0 1 0 96.2 69.1M58 52H98' },
  H: { width: 76, path: 'M0 0V100M76 0V100M17 49H76' },
  I: { width: 0, path: 'M0 0V100' },
  J: { width: 46, trim: [6, 0], path: 'M46 0V73A27 27 0 0 1 0 90' },
  K: { width: 62, trim: [0, 6], path: 'M0 0V100M58 0L18 49L62 100' },
  L: { width: 52, trim: [0, 9], path: 'M0 0V100H52' },
  M: { width: 92, path: 'M0 100V0L46 66L92 0M92 19V100' },
  N: { width: 78, path: 'M0 100V0L62 79.5M78 0V100' },
  O: { width: 100, trim: [4, 4], path: 'M87.9 17.4A50 50 0 1 1 73.5 5.9' },
  P: { width: 62, trim: [0, 8], path: 'M0 100V0H34A28 28 0 0 1 34 56H17' },
  Q: { width: 100, trim: [4, 4], path: 'M87.9 17.4A50 50 0 1 1 73.5 5.9M66 66L98 100' },
  R: { width: 64, trim: [0, 5], path: 'M0 100V0H34A28 28 0 0 1 34 56H17M36 56L64 100' },
  S: {
    width: 60,
    trim: [3, 3],
    path: 'M55 15C50 5 41 0 30 0C15 0 4 10 4 25C4 41 17 45 30 49C44 53 60 58 60 75C60 91 47 100 31 100C17 100 6 94 0 82',
  },
  T: { width: 74, trim: [6, 6], path: 'M0 0H74M37 17V100' },
  U: { width: 76, path: 'M0 0V62A38 38 0 0 0 76 62V0' },
  V: { width: 82, trim: [9, 9], path: 'M0 0L41 100L82 0' },
  W: { width: 122, trim: [7, 7], path: 'M0 0L32 100L61 16L90 100L122 0' },
  X: { width: 72, trim: [6, 6], path: 'M0 0L72 100M72 0L44 38.9M28 61.1L0 100' },
  Y: { width: 74, trim: [9, 9], path: 'M0 0L37 48L74 0M37 65V100' },
  Z: { width: 66, trim: [4, 4], path: 'M0 0H66L0 100H66' },
  '0': { width: 72, trim: [3, 3], path: 'M62.5 16.4A36 50 0 1 1 49 3.3' },
  '1': { width: 24, trim: [4, 0], path: 'M0 18L24 0V100' },
  '2': { width: 58, trim: [3, 4], path: 'M2 28A27 27 0 1 1 50 44L0 100H58' },
  '3': { width: 56, trim: [3, 3], path: 'M6 13A24 24 0 1 1 28 47H22M28 47A27 27 0 1 1 1 84' },
  '4': { width: 62, trim: [6, 4], path: 'M44 0L0 71H62M44 47V100' },
  '5': { width: 60, trim: [2, 3], path: 'M53 0H12L8 36M19 40A31 31 0 1 1 0 84' },
  '6': { width: 62, trim: [3, 3], path: 'M45 0L8 49M31 38A31 31 0 1 1 3 55.7' },
  '7': { width: 58, trim: [4, 9], path: 'M0 0H58L18 100' },
  '8': { width: 58, trim: [3, 3], path: 'M29 45A22.5 22.5 0 1 1 30 45M29 45A27.5 27.5 0 1 0 30 45' },
  '9': { width: 62, trim: [3, 3], path: 'M17 100L54 51M31 62A31 31 0 1 1 59 44.3' },
  '-': { width: 30, trim: [3, 3], path: 'M0 54H30' },
};

/** Small letters, used only for the letter of a planet. */
export const PLANET_LETTERS: Readonly<Record<string, Letter>> = {
  b: { width: 60, path: 'M0 0V100M0 70A30 30 0 1 1 5 86.6' },
  c: { width: 54, path: 'M51.2 48.8A30 30 0 1 0 51.2 91.2' },
  d: { width: 60, path: 'M60 0V100M60 70A30 30 0 1 0 55 86.6' },
  e: { width: 60, path: 'M17 70H60A30 30 0 1 0 51.2 91.2' },
  f: { width: 36, path: 'M36 3A22 22 0 0 0 14 24V100M0 44H34' },
  g: { width: 60, path: 'M60 40V104A28 28 0 0 1 8 116M60 70A30 30 0 1 0 55 86.6' },
  h: { width: 52, path: 'M0 0V100M0 66A26 26 0 0 1 52 66V100' },
};
