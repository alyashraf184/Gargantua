/** Red, green and blue, each from 0 to 1. This is what the graphics card wants. */
export type Rgb = readonly [red: number, green: number, blue: number];

/**
 * How hot a star is decides its color: cool ones glow red, hot ones blue.
 * These are art colors along the real order, a bit stronger than your eyes
 * would see them.
 */
const COLORS: readonly { kelvin: number; color: Rgb }[] = [
  { kelvin: 2400, color: [0.9, 0.36, 0.24] },
  { kelvin: 3200, color: [0.98, 0.5, 0.28] },
  { kelvin: 4400, color: [1, 0.72, 0.42] },
  { kelvin: 5300, color: [1, 0.86, 0.6] },
  { kelvin: 6500, color: [1, 0.95, 0.86] },
  { kelvin: 9500, color: [0.8, 0.88, 1] },
];

export function starColor(kelvin: number): Rgb {
  const upper = COLORS.findIndex((entry) => entry.kelvin >= kelvin);
  const hotter = COLORS[upper] ?? COLORS.at(-1);
  const cooler = COLORS[upper - 1] ?? hotter;
  if (!hotter || !cooler) return [1, 1, 1];
  const span = hotter.kelvin - cooler.kelvin;
  const share = span === 0 ? 0 : (kelvin - cooler.kelvin) / span;
  const mix = (index: 0 | 1 | 2): number =>
    cooler.color[index] + (hotter.color[index] - cooler.color[index]) * share;
  return [mix(0), mix(1), mix(2)];
}
