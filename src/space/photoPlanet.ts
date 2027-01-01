import type { Planet } from '../data/types';
import { marbleUniforms } from './marble';

/** What a planet is like: stripes of clouds, how many clouds, and glowing cracks. */
const KINDS: Readonly<Record<Planet['terrain'], readonly [stripes: number, clouds: number, cracks: number]>> = {
  twilight: [0, 0.5, 0],
  ice: [0, 0.15, 0],
  lava: [0, 0, 1],
  storm: [0.55, 0.9, 0],
  deep: [0, 0.35, 0],
  bare: [0, 0, 0],
  floes: [0, 0.6, 0],
  ash: [0, 0.35, 0.32],
  blue: [1, 0.7, 0],
};
/** The colors of the marbles on the map, a bit more like real stone. */
const GREYER = 0.3;

const stone = ([r, g, b]: readonly number[], dark = 1): number[] => {
  const grey = (r + g + b) / 3;
  return [r, g, b].map((part) => (part + (grey - part) * GREYER) * dark);
};

/** How a planet looks in a picture that should look like a photo. */
export interface PhotoLook {
  /** Three colors of the ground, from dark to light. */
  low: number[];
  mid: number[];
  high: number[];
  air: number[];
  /** A number of its own, stripes, clouds, and glowing cracks. */
  kind: number[];
}

/** @param own any number. It decides where the mountains and the clouds are. */
export function photoLook(planet: Planet, own: number): PhotoLook {
  const { 'uBand[0]': bands, uAir } = marbleUniforms(planet) as { 'uBand[0]': number[]; uAir: number[] };
  return {
    low: stone(bands.slice(0, 3), 0.8),
    mid: stone(bands.slice(3, 6)),
    high: stone(bands.slice(6, 9), 0.95),
    air: uAir,
    kind: [own, ...KINDS[planet.terrain]],
  };
}
