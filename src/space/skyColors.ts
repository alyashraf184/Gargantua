import type { Planet } from '../data/types';
import { between } from '../logic/ease';
import type { Rgb } from '../logic/starColor';
import type { DustColors } from './deepField';

/** The dust in open space, far from any planet. */
export const OPEN_SPACE: DustColors = {
  deep: [0.02, 0.045, 0.1],
  light: [0.05, 0.13, 0.2],
  seam: [0.4, 0.6, 0.72],
};

/** The dust near a planet takes on its colors. */
export const SKY_NEAR: Readonly<Record<Planet['terrain'], DustColors>> = {
  twilight: { deep: [0.09, 0.03, 0.09], light: [0.32, 0.11, 0.12], seam: [1, 0.62, 0.48] },
  ice: { deep: [0.03, 0.045, 0.14], light: [0.13, 0.15, 0.36], seam: [0.72, 0.82, 1] },
  lava: { deep: [0.05, 0.02, 0.02], light: [0.26, 0.09, 0.04], seam: [1, 0.55, 0.2] },
  storm: { deep: [0.02, 0.07, 0.09], light: [0.08, 0.25, 0.24], seam: [0.66, 1, 0.84] },
  deep: { deep: [0.03, 0.05, 0.13], light: [0.15, 0.21, 0.36], seam: [0.8, 0.88, 1] },
  bare: { deep: [0.045, 0.02, 0.03], light: [0.22, 0.09, 0.07], seam: [1, 0.76, 0.56] },
  floes: { deep: [0.02, 0.07, 0.1], light: [0.26, 0.17, 0.18], seam: [1, 0.78, 0.7] },
  ash: { deep: [0.05, 0.03, 0.065], light: [0.27, 0.15, 0.1], seam: [1, 0.72, 0.36] },
  blue: { deep: [0.015, 0.04, 0.15], light: [0.06, 0.17, 0.44], seam: [0.72, 0.88, 1] },
};

function mix(a: Rgb, b: Rgb, share: number): Rgb {
  return [between(a[0], b[0], share), between(a[1], b[1], share), between(a[2], b[2], share)];
}

export function mixDust(from: DustColors, to: DustColors, share: number): DustColors {
  return {
    deep: mix(from.deep, to.deep, share),
    light: mix(from.light, to.light, share),
    seam: mix(from.seam, to.seam, share),
  };
}
