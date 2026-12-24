/** Keep a number between 0 and 1. */
export function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/**
 * Goes from 0 to 1 between two moments, with a soft start and a soft stop.
 * Before `from` it is 0, and after `to` it stays 1.
 */
export function ramp(now: number, from: number, to: number): number {
  const share = clamp01((now - from) / (to - from));
  return share * share * (3 - 2 * share);
}

/** The value a given share of the way from one number to another. */
export function between(from: number, to: number, share: number): number {
  return from + (to - from) * share;
}
