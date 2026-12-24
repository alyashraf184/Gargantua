import type { Pen } from '../art/paintTexture';
import { Random } from '../art/random';
import type { Color } from './agate';
import { Noise } from './noise';

/** One color of the sky: where it sits (0 is the top, 1 the bottom) and how solid it is. */
export type SkyStop = readonly [at: number, color: Color, solid: number];

type Channel = 0 | 1 | 2;
const CHANNELS: readonly Channel[] = [0, 1, 2];

const SHADES = 512;

/** The air near the ground, in soft wavy bands like the inside of a polished stone. */
export function paintAir(pen: Pen, stops: readonly SkyStop[], seed: number): void {
  const { width, height } = pen.canvas;
  const image = pen.createImageData(width, height);
  const stripe = skyStripe(stops);
  const noise = new Noise(seed);
  const random = new Random(seed);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const waves = noise.at(x * 0.006, y * 0.016) * 0.022 + noise.at(x * 0.017, y * 0.06) * 0.007;
      const at = Math.min(0.999, Math.max(0, y / height + waves));
      // Every now and then a fine, slightly brighter band.
      const band = Math.exp(-((((at * 13 + waves * 30) % 1) - 0.5) ** 2) / 0.004) * 0.05;
      const grain = (random.next() - 0.5) * 5;
      const from = Math.floor(at * SHADES) * 4;
      const i = (y * width + x) * 4;
      for (const c of CHANNELS) {
        const plain = stripe[from + c] ?? 0;
        image.data[i + c] = plain + (255 - plain) * band + grain;
      }
      image.data[i + 3] = stripe[from + 3] ?? 0;
    }
  }
  pen.putImageData(image, 0, 0);
}

/** All colors of the sky from top to bottom, ready to be looked up. */
function skyStripe(stops: readonly SkyStop[]): Float32Array {
  const stripe = new Float32Array(SHADES * 4);
  for (let i = 0; i < SHADES; i++) {
    const at = i / SHADES;
    const below = Math.max(1, stops.findIndex(([stop]) => stop > at));
    const [start, startColor, startSolid] = stops[below - 1]!;
    const [end, endColor, endSolid] = stops[below]!;
    const share = (at - start) / (end - start);
    const solid = startSolid + (endSolid - startSolid) * share;
    stripe.set([...blend(startColor, endColor, share), solid * 255], i * 4);
  }
  return stripe;
}

/** Small stars. A few are bigger and slightly warmer or cooler than the rest. */
export function paintStars(
  pen: Pen,
  { width, height }: { width: number; height: number },
  count: number,
  seed: number,
): void {
  const random = new Random(seed);
  const colors = ['255, 255, 255', '255, 232, 206', '208, 224, 255'];
  for (let i = 0; i < count; i++) {
    const isBig = random.next() > 0.93;
    const radius = isBig ? 0.9 + random.next() * 0.6 : 0.35 + random.next() * 0.45;
    const brightness = isBig ? 0.85 : 0.2 + random.next() * 0.5;
    pen.fillStyle = `rgba(${colors[Math.floor(random.next() * colors.length)]}, ${brightness})`;
    pen.beginPath();
    pen.arc(random.next() * width, random.next() * height, radius, 0, Math.PI * 2);
    pen.fill();
  }
}

/** A neighbor planet, lit from one side and dark on the other. */
export function paintPlanetDisc(pen: Pen, color: Color, sunX: number, sunY: number, seed: number): void {
  const noise = new Noise(seed);
  const length = Math.hypot(sunX, sunY, 0.35);
  paintDisc(pen, (x, y, z) => {
    const facing = Math.max(0, (x * sunX + y * sunY + z * 0.35) / length + 0.12) / 1.12;
    const bands = 1 + noise.at(x * 2, y * 6 + noise.at(x * 4, y * 4)) * 0.22;
    const light = (0.05 + 0.95 * facing ** 1.15) * bands;
    return [color[0] * light + 8, color[1] * light + 9, color[2] * light + 18];
  });
}

/** Fill a circle dot by dot. x and y run from -1 to 1, z is how much a dot faces us. */
function paintDisc(pen: Pen, colorAt: (x: number, y: number, z: number) => Color): void {
  const size = pen.canvas.width;
  const radius = size / 2 - 1;
  const image = pen.createImageData(size, size);
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const x = (column + 0.5 - size / 2) / radius;
      const y = (row + 0.5 - size / 2) / radius;
      const distance = Math.hypot(x, y);
      const solid = Math.min(1, (1 - distance) * radius + 0.5);
      if (solid <= 0) continue;
      const color = colorAt(x, y, Math.sqrt(Math.max(0, 1 - distance ** 2)));
      image.data.set([...color, solid * 255], (row * size + column) * 4);
    }
  }
  pen.putImageData(image, 0, 0);
}

function blend(from: Color, to: Color, share: number): Color {
  const mix = (c: Channel): number => from[c] + (to[c] - from[c]) * share;
  return [mix(0), mix(1), mix(2)];
}
