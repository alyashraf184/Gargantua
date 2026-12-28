import { alongColors, css, rgb, type Rgb } from './color';
import type { Point } from './field';
import { Noise } from './noise';
import { Random } from './random';

/** A sky made of huge soft rings around the star, like the bands of an agate. */
export interface SkyLook {
  seed: string;
  /** Middle of the rings, in pixels from the top left of the picture. */
  center: Point;
  /** Colors from the star outward, spread evenly over this many pixels. */
  colors: readonly string[];
  reach: number;
  /** The first color ends this far away from the middle. Left out, the colors begin in the middle. */
  begins?: number;
  /** Rings are flattened a little, because skies look wider than tall. */
  flatten: number;
  rings: { width: number; strength: number };
  /** How much the rings bend out of shape. */
  wobble: number;
}

/** The sky is soft, so it is painted at half size and then stretched. */
export const SKY_SCALE = 2;

/** Paints a sky into a picture that is already half the wanted size. */
export function paintSky(context: CanvasRenderingContext2D, look: SkyLook): void {
  const { width, height } = context.canvas;
  const noise = new Noise(`${look.seed} sky`);
  const random = new Random(`${look.seed} dither`);
  const image = context.createImageData(width, height);
  const list = listOfColors(look.colors.map(rgb));
  const ringOffsets = ringPattern(look);
  const { begins = 0 } = look;

  let at = 0;
  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) {
      const x = column * SKY_SCALE - look.center.x;
      const y = (row * SKY_SCALE - look.center.y) * look.flatten;
      const bend =
        noise.at(column / 210, row / 95) * look.wobble +
        noise.at(column / 60 + 9, row / 22) * look.wobble * 0.16;
      const distance = Math.hypot(x, y) + bend;
      const ring = ringOffsets[Math.max(0, Math.round(distance)) % ringOffsets.length];
      const place = Math.max(0, Math.min(1, (distance - begins) / look.reach + ring));
      const color = list[Math.round(place * (list.length - 1))];
      // Tiny random changes hide the steps between two very similar colors.
      const speck = random.between(-1.6, 1.6);
      image.data[at++] = color[0] + speck;
      image.data[at++] = color[1] + speck;
      image.data[at++] = color[2] + speck;
      image.data[at++] = 255;
    }
  }
  context.putImageData(image, 0, 0);
}

/**
 * Sprinkles stars over a picture of this size.
 *
 * @param brightnessAt how visible stars are at a spot. Both numbers run from 0
 * to 1, from the left and from the top.
 */
export function paintStars(
  context: CanvasRenderingContext2D,
  { width, height }: { width: number; height: number },
  random: Random,
  count: number,
  brightnessAt: (x: number, y: number) => number,
): void {
  for (let i = 0; i < count; i++) {
    const x = random.next();
    const y = random.next();
    // Many faint stars and only a few bright ones, as in a real sky.
    const size = 0.5 + 1.1 * random.next() ** 3;
    const brightness = random.between(0.25, 0.95) * brightnessAt(x, y);
    context.fillStyle = css(rgb(random.pick(STAR_COLORS)), brightness);
    context.beginPath();
    context.arc(x * width, y * height, size, 0, Math.PI * 2);
    context.fill();
  }
}

const STAR_COLORS = ['#ffffff', '#cfdcff', '#ffe4c8'] as const;

function listOfColors(colors: readonly Rgb[]): Rgb[] {
  return Array.from({ length: 1024 }, (_, i) => alongColors(colors, i / 1023));
}

/** For every pixel of distance: how much this ring is ahead or behind in color. */
function ringPattern({ seed, rings }: SkyLook): Float32Array {
  const random = new Random(`${seed} rings`);
  const pattern = new Float32Array(4096);
  let from = 0;
  let previous = 0;
  while (from < pattern.length) {
    const width = rings.width * random.between(0.35, 1.7);
    const offset = random.between(-1, 1) * rings.strength;
    for (let i = 0; i < width && from + i < pattern.length; i++) {
      // Each ring starts with a clear edge and then melts into the next one.
      const settle = Math.min(1, i / 2.5);
      const melt = 1 - (i / width) * 0.7;
      pattern[Math.floor(from + i)] = (previous + (offset - previous) * settle) * melt;
    }
    previous = offset * 0.3;
    from += Math.ceil(width);
  }
  return pattern;
}
