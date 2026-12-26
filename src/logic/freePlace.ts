/** A rectangle on the screen. */
export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Forgives the tiny mistakes computers make with fractions. */
const TINY = 0.01;

/**
 * Finds room for a new box. It may only move up and down, and it takes the free
 * spot that is closest to where it wants to be.
 *
 * @param gap how far it stays away from the others
 * @param lowest how far down its upper edge may be
 * @returns the height of its upper edge, or undefined if there is no room at all
 */
export function freeTop(
  box: Box,
  others: readonly Box[],
  gap: number,
  lowest: number,
): number | undefined {
  const { left, top: home, width, height } = box;
  const inTheWay = others.filter((it) => it.left < left + width + gap && left < it.left + it.width + gap);
  const below = (it: Box): number => it.top + it.height + gap;
  const above = (it: Box): number => it.top - height - gap;
  const isFree = (top: number): boolean =>
    top >= 0 &&
    top <= lowest &&
    inTheWay.every((it) => top >= below(it) - TINY || top <= above(it) + TINY);
  const spots = [home, ...inTheWay.map(below), ...inTheWay.map(above)].filter(isFree);
  return spots.sort((a, b) => Math.abs(a - home) - Math.abs(b - home))[0];
}
