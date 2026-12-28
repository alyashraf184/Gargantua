import { Random } from '../art/random';
import { Noise } from './noise';

/** Outlines of the land. Each takes an x and returns a height above the base line. */
export type Outline = (x: number) => number;

/** Long soft dunes with a gentle crest. */
export function dunes(seed: number, height: number, stretch = 1): Outline {
  const noise = new Noise(seed);
  return (x) => {
    const long = 1 - Math.abs(noise.at(x * 0.0021 * stretch));
    const wide = noise.at(x * 0.0058 * stretch + 30);
    const small = noise.at(x * 0.021 * stretch + 60);
    return height * (long ** 2 * 0.75 + wide * 0.22 + small * 0.035);
  };
}

/** Sharp ice: straight slopes between uneven corners. */
export function iceRidges(seed: number, height: number, step: number): Outline {
  const noise = new Noise(seed);
  const cornerX = (i: number): number => (i + noise.at(i * 7.3, 5) * 0.36) * step;
  const cornerY = (i: number): number => {
    const peak = 1 - Math.abs(noise.at(i * step * 0.0031));
    const jag = noise.at(i * 3.7, 11);
    return height * (peak ** 2.2 * 0.8 + jag * 0.2);
  };
  return (x) => {
    let i = Math.floor(x / step);
    if (x < cornerX(i)) i--;
    else if (x >= cornerX(i + 1)) i++;
    const share = (x - cornerX(i)) / (cornerX(i + 1) - cornerX(i));
    return cornerY(i) + (cornerY(i + 1) - cornerY(i)) * share;
  };
}

/** Basalt: cooling lava cracks into tall columns. They break off in wide steps. */
export function basaltColumns(seed: number, height: number, width: number): Outline {
  const noise = new Noise(seed);
  const random = new Random(seed);
  const offsets = Array.from({ length: 512 }, () => random.next() - 0.5);
  const step = height * 0.2;
  return (x) => {
    const place = x / width + noise.at(x * 0.016) * 0.8;
    const column = Math.floor(place);
    const inside = place - column;
    const hill = height * (1 - Math.abs(noise.at(column * width * 0.0024))) ** 1.7;
    const terrace = Math.floor(hill / step + noise.at(column * 0.21, 3) * 0.7) * step;
    const own = offsets[column & 511] ?? 0;
    const slant = own * (inside - 0.5) * width * 0.5;
    const gap = Math.min(inside, 1 - inside) * width < 1 ? 2.5 : 0;
    return terrace + hill * 0.12 + own * step * 0.4 + slant - gap;
  };
}

/** Old craters: flat bowls with a raised edge, on land that is almost even. */
export function craters(seed: number, height: number, width: number): Outline {
  const noise = new Noise(seed);
  const random = new Random(seed);
  const bowls = Array.from({ length: 128 }, () => ({ at: random.between(0.3, 0.7), size: random.between(0.12, 0.34) }));
  return (x) => {
    const place = x / width;
    const number = Math.floor(place);
    const { at, size } = bowls[number & 127] ?? bowls[0]!;
    /** 0 in the middle of the bowl, and 1 on its edge. */
    const out = Math.abs(place - number - at) / size;
    const bowl = out < 1 ? out ** 4 * 1.35 - 0.95 : 0.4 * Math.exp((1 - out) * 5);
    return height * (0.55 + noise.at(x * 0.0024) * 0.45 + bowl * size * 1.6);
  };
}

/** Flat in the middle, where ships land. The given land rises on both sides. */
export function flatMiddle(land: Outline, flatHalfWidth: number, rise: number): Outline {
  return (x) => {
    const share = Math.min(1, Math.max(0, (Math.abs(x) - flatHalfWidth) / 520));
    const ease = share * share * (3 - 2 * share);
    return ease * (rise + land(x));
  };
}
