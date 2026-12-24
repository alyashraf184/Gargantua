/**
 * How strongly the wind blows right now, from 0 (a calm breeze) to 1 (a gust).
 *
 * Three slow waves with different rhythms are added up. Only when they happen
 * to rise together does a gust come, so nobody can guess when the next one is.
 */
export function gustAt(seconds: number): number {
  const waves =
    Math.sin(seconds * 0.23 + 1.1) + Math.sin(seconds * 0.37 + 4) + Math.sin(seconds * 0.61 + 2.4);
  const t = Math.min(1, Math.max(0, (waves - 0.7) / 1.5));
  return t * t * (3 - 2 * t);
}
