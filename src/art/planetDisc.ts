import { alongColors, mixColors, rgb, type Rgb } from './color';
import { Noise } from './noise';

/** A planet seen from far away, with wavy bands like a polished stone ball. */
export interface PlanetLook {
  seed: string;
  /** Colors of the bands, from the top of the ball to the bottom. */
  colors: readonly string[];
  /** How much the bands wander, as a share of the radius. */
  waves: number;
}

/** Points from the planet toward its star. z is positive toward the viewer. */
export interface LightFrom {
  x: number;
  y: number;
  z: number;
  color: string;
}

const NIGHT = rgb('#0a0e22');

/**
 * Paints a ball that fills the whole (square) picture. One side is lit by the
 * star and the other side is night, just like our Moon in its phases.
 */
export function paintPlanet(
  context: CanvasRenderingContext2D,
  look: PlanetLook,
  light: LightFrom,
): void {
  const size = context.canvas.width;
  const image = context.createImageData(size, size);
  const noise = new Noise(look.seed);
  const colors = look.colors.map(rgb);
  const starlight = rgb(light.color);
  const length = Math.hypot(light.x, light.y, light.z);
  const radius = size / 2;

  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const x = (column + 0.5) / radius - 1;
      const y = (row + 0.5) / radius - 1;
      const r = Math.hypot(x, y);
      // One soft pixel at the edge, so the circle does not look jagged.
      const opacity = Math.min(1, Math.max(0, (1 - r) * radius));
      if (opacity === 0) continue;

      const z = Math.sqrt(Math.max(0, 1 - r * r));
      // Dividing by z squeezes the pattern toward the edge, as on a real ball.
      const bend = 0.6 + 0.4 * z;
      const wander = noise.layered((x / bend) * 1.6, (y / bend) * 3.2, 3) - 0.5;
      const stone = alongColors(colors, 0.5 + (y / bend) * 0.42 + wander * look.waves);
      const facing = (x * light.x + y * light.y + z * light.z) / length;
      const day = Math.min(1, Math.max(0, facing * 1.25 + 0.06)) ** 0.75;
      const lit = stone.map((value, i) => (value * (0.45 + (0.55 * starlight[i]) / 255)));
      const color = mixColors(NIGHT, lit as unknown as Rgb, day);
      const at = (row * size + column) * 4;
      image.data[at] = color[0];
      image.data[at + 1] = color[1];
      image.data[at + 2] = color[2];
      image.data[at + 3] = opacity * 255;
    }
  }
  context.putImageData(image, 0, 0);
}
