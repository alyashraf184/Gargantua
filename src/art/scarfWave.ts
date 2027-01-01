import type { Point } from './field';

/**
 * A scarf that waves slowly while somebody only stands there. It always points to the same
 * side of the picture, whichever way the explorer looks.
 *
 * @param facing 1 looks to the right, and -1 to the left
 * @param rest 0 stands, and 1 sits
 * @param wind above 1 it flies higher and quicker
 */
export function scarfInWind(time: number, facing: -1 | 1, rest = 0, wind = 1): Point[] {
  return Array.from({ length: 8 }, (_, i) => ({
    x: (-4 - i * 4) * facing - (facing === -1 ? 4 : 0) - rest * 5,
    y: -33 + rest * 12 + i * 0.7 * (2 - wind) + Math.sin(time * 1.9 * wind - i * 0.75) * i * 0.55 * wind,
  }));
}
