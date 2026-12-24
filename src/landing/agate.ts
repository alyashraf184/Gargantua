import type { Pen } from '../art/paintTexture';
import { Random } from '../art/random';
import { Noise } from './noise';

/**
 * Paints landforms as polished agate: wavy layers of stone with fine bright
 * seams, a lit edge toward the star, and more haze the further away they are.
 */

export type Color = readonly [red: number, green: number, blue: number];

/** One layer of the stone, from the top down. */
export interface StoneLayer {
  /** Thickness in pixels. */
  size: number;
  color: Color;
  /** How bright the thin line above this layer is, from 0 to 1. */
  seam?: number;
}

export interface StoneLook {
  layers: readonly StoneLayer[];
  seamColor: Color;
  /** How far the seams light up the stone around them. 0 for normal stone. */
  seamGlow: number;
  /** How strongly the layers wave. */
  fold: number;
  /** 0 keeps the layers level, 1 makes them follow the surface above. */
  follow: number;
  /** The light of the star on the edges that face it. */
  light: Color;
  lightFrom: 'left' | 'right';
  /** Far away things take on the color of the air: at the top edge, and lower down. */
  haze: { color: Color; top: number; bottom: number };
}

export interface StoneSize {
  /** How many pixels on screen one dot of the picture covers. Far, hazy land needs fewer dots. */
  dot: number;
  /** Makes the layers thinner for land that is further away. 1 is full size. */
  layerScale: number;
  seed: number;
}

/** @param surface gives the top edge of the land at each x, measured from the top of the picture. */
export function paintStone(
  pen: Pen,
  look: StoneLook,
  surface: (x: number) => number,
  { dot, layerScale, seed }: StoneSize,
): void {
  const { width, height } = pen.canvas;
  const image = pen.createImageData(width, height);
  const pixels = image.data;
  const stripe = layerStripe(look, Math.max(0.9, (1.1 * dot) / layerScale));
  const thickness = look.layers.reduce((sum, { size }) => sum + size, 0) * layerScale;
  const noise = new Noise(seed);
  const random = new Random(seed + 1);
  const [lightRed, lightGreen, lightBlue] = look.light;
  const [hazeRed, hazeGreen, hazeBlue] = look.haze.color;
  const toLight = look.lightFrom === 'right' ? 1 : -1;

  for (let column = 0; column < width; column++) {
    const x = column * dot;
    const top = surface(x);
    // Land that falls away toward the star catches its light.
    const slope = (surface(x + 3) - surface(x - 3)) / 6;
    const facing = Math.min(1, Math.max(0, 0.35 + slope * toLight * 1.1));

    for (let row = Math.max(0, Math.floor(top / dot)); row < height; row++) {
      const y = row * dot;
      const depth = y - top;
      const waves = noise.at(x * 0.0052, y * 0.011) * 0.62 + noise.at(x * 0.019, y * 0.03) * 0.13;
      const level = y * (1 - look.follow) + depth * look.follow;
      const at = (level / thickness + waves * look.fold + 8) % 1;
      const from = Math.floor(at * STRIPE) * 3;

      const shade = 0.55 + 0.45 * Math.exp(-depth / 85);
      const edge = Math.exp(-depth / (1.4 * Math.max(1, dot))) * facing;
      const warm = Math.exp(-depth / 24) * facing * 0.3;
      const light = Math.min(1, edge * 0.95 + warm);
      const haze = look.haze.top + (look.haze.bottom - look.haze.top) * Math.min(1, depth / 170);
      const grain = (random.next() - 0.5) * 9;

      const mix = (stone: number, lit: number, air: number): number => {
        const shaded = stone * shade * (1 - light) + lit * light;
        return shaded * (1 - haze) + air * haze + grain;
      };
      const i = (row * width + column) * 4;
      pixels[i] = mix(stripe[from] ?? 0, lightRed, hazeRed);
      pixels[i + 1] = mix(stripe[from + 1] ?? 0, lightGreen, hazeGreen);
      pixels[i + 2] = mix(stripe[from + 2] ?? 0, lightBlue, hazeBlue);
      pixels[i + 3] = Math.min(1, depth / dot + 1) * 255; // a soft upper edge
    }
  }
  pen.putImageData(image, 0, 0);
}

const STRIPE = 2048;

/** All layers in one long stripe of colors, so each pixel only has to look one up. */
function layerStripe({ layers, seamColor, seamGlow }: StoneLook, seamWidth: number): Float32Array {
  const stripe = new Float32Array(STRIPE * 3);
  const thickness = layers.reduce((sum, { size }) => sum + size, 0);
  let start = 0;
  layers.forEach((layer, index) => {
    const next = layers[(index + 1) % layers.length] ?? layer;
    for (let i = Math.round((start / thickness) * STRIPE); i < STRIPE; i++) {
      const down = (i / STRIPE) * thickness - start;
      if (down >= layer.size) break;
      // The last third of a layer blends into the next one.
      const blend = Math.max(0, down / layer.size - 0.62) / 0.38;
      const above = (layer.seam ?? 0) * seamShine(down, seamWidth, seamGlow);
      const below = (next.seam ?? 0) * seamShine(layer.size - down, seamWidth, seamGlow);
      const shine = Math.min(1, above + below);
      for (let c = 0; c < 3; c++) {
        const stone = layer.color[c as 0 | 1 | 2] * (1 - blend) + next.color[c as 0 | 1 | 2] * blend;
        stripe[i * 3 + c] = stone * (1 - shine) + seamColor[c as 0 | 1 | 2] * shine;
      }
    }
    start += layer.size;
  });
  return stripe;
}

/** Bright on the seam itself, then a quick fall, plus a wide glow if it is hot. */
function seamShine(distance: number, width: number, glow: number): number {
  return Math.exp(-((distance / width) ** 2)) + glow * 0.5 * Math.exp(-distance / 5);
}
