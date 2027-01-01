import type Phaser from 'phaser';
import type { Planet } from '../data/types';
import { ramp } from '../logic/ease';
import type { Point } from '../logic/lens';
import type { Rgb } from '../logic/starColor';
import { sharpnessOf } from '../view';
import { MARBLE_GLSL } from './marbleGlsl';

/** What kind of stone a planet is carved from. */
interface MarbleLook {
  /** Four colors, from the darkest layer to the lightest. */
  bands: readonly [Rgb, Rgb, Rgb, Rgb];
  seam: Rgb;
  /** 1 for seams that shine by themselves. */
  seamGlow: number;
  /** The color of the glow around it. */
  air: Rgb;
  layers: number;
  /** 0 has layers from top to bottom, 1 has rings around one spot. */
  eye: number;
}

/** One look per kind of ground, so a new planet in the data gets one for free. */
const LOOKS: Readonly<Record<Planet['terrain'], MarbleLook>> = {
  // Dusk plum, rust and coral.
  twilight: {
    bands: [[0.2, 0.075, 0.19], [0.46, 0.16, 0.26], [0.76, 0.35, 0.25], [0.97, 0.68, 0.55]],
    seam: [1, 0.88, 0.74],
    seamGlow: 0,
    air: [1, 0.46, 0.34],
    layers: 9,
    eye: 0.25,
  },
  // Deep blue, lavender and pale ice.
  ice: {
    bands: [[0.06, 0.1, 0.29], [0.22, 0.3, 0.6], [0.56, 0.54, 0.86], [0.88, 0.95, 1]],
    seam: [0.94, 0.98, 1],
    seamGlow: 0,
    air: [0.5, 0.66, 1],
    layers: 9,
    eye: 0.8,
  },
  // Nearly black stone with glowing seams.
  lava: {
    bands: [[0.03, 0.022, 0.032], [0.075, 0.05, 0.062], [0.13, 0.08, 0.082], [0.21, 0.125, 0.11]],
    seam: [1, 0.43, 0.1],
    seamGlow: 1,
    air: [1, 0.42, 0.18],
    layers: 8,
    eye: 0.1,
  },
  // Sea-green clouds with a little violet, and one great storm.
  storm: {
    bands: [[0.04, 0.16, 0.2], [0.13, 0.4, 0.4], [0.42, 0.72, 0.6], [0.88, 0.97, 0.88]],
    seam: [0.8, 0.74, 0.98],
    seamGlow: 0,
    air: [0.5, 1, 0.8],
    layers: 12,
    eye: 0.45,
  },
  // White and mint-colored ice with one dark, watery eye.
  deep: {
    bands: [[0.05, 0.13, 0.31], [0.2, 0.47, 0.58], [0.64, 0.83, 0.87], [0.95, 0.98, 0.98]],
    seam: [0.8, 0.76, 0.97],
    seamGlow: 0,
    air: [0.6, 0.9, 1],
    layers: 7,
    eye: 0.95,
  },
  // Pale bone, rust and charcoal, with hardly any glow: there is no air to shine.
  bare: {
    bands: [[0.13, 0.06, 0.075], [0.44, 0.19, 0.15], [0.76, 0.5, 0.36], [0.95, 0.86, 0.74]],
    seam: [1, 0.95, 0.86],
    seamGlow: 0,
    air: [0.42, 0.18, 0.12],
    layers: 8,
    eye: 0.6,
  },
  // Turquoise water with white ice and coral, and one very big eye.
  floes: {
    bands: [[0.05, 0.27, 0.36], [0.24, 0.64, 0.68], [0.97, 0.66, 0.57], [0.98, 0.96, 0.93]],
    seam: [1, 1, 0.98],
    seamGlow: 0.05,
    air: [0.42, 0.78, 0.82],
    layers: 9,
    eye: 1.15,
  },
  // Sulfur yellow and rust between dark ash, and glowing cracks.
  ash: {
    bands: [[0.2, 0.15, 0.22], [0.62, 0.29, 0.2], [0.93, 0.76, 0.33], [0.42, 0.35, 0.4]],
    seam: [1, 0.56, 0.22],
    seamGlow: 0.55,
    air: [0.9, 0.6, 0.36],
    layers: 10,
    eye: 0.2,
  },
  // Deep blue all over, with long white stripes of clouds. This color was really measured.
  blue: {
    bands: [[0.03, 0.09, 0.36], [0.09, 0.27, 0.72], [0.26, 0.56, 0.93], [0.82, 0.93, 1]],
    seam: [0.94, 0.98, 1],
    seamGlow: 0.12,
    air: [0.32, 0.58, 1],
    layers: 15,
    eye: 0.35,
  },
};

/** The color of the air around a planet, for things that should match it. From 0 to 255. */
export function airColorOf(planet: Planet): Rgb {
  const [r, g, b] = LOOKS[planet.terrain].air;
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

/** The square we draw on is this much bigger than the planet, to fit the glow. */
export const MARBLE_REACH = 1.6;

/** The same number for the same name, every time. */
function seedFrom(name: string): number {
  let sum = 7;
  for (const letter of name) sum = (sum * 31 + letter.charCodeAt(0)) % 997;
  return sum / 13;
}

/** Everything the graphics card has to know about one planet. */
export function marbleUniforms(planet: Planet): Record<string, number | number[]> {
  const look = LOOKS[planet.terrain];
  return {
    uSeed: seedFrom(planet.id),
    'uBand[0]': look.bands.flat(),
    uSeam: [...look.seam],
    uSeamGlow: look.seamGlow,
    uAir: [...look.air],
    uLayers: look.layers,
    uEye: look.eye,
  };
}

export class Marble {
  readonly shader: Phaser.GameObjects.Shader;
  /** Points toward the star that lights it. Length 1. */
  private readonly sun: Point = { x: -1, y: 0 };
  /** Radians per second. 0 stands still. */
  spin = 0.03;
  /** 0 is invisible. */
  fade = 1;
  /** 1 is only a dark shape. */
  dark = 0;
  private turned = 0;
  private radius = 1;

  constructor(scene: Phaser.Scene, planet: Planet, place: Point, radius: number) {
    this.shader = scene.add.shader(
      {
        name: 'Marble',
        fragmentSource: MARBLE_GLSL,
        initialUniforms: { uReach: MARBLE_REACH, ...marbleUniforms(planet) },
        setupUniforms: (set: (name: string, value: unknown) => void) => {
          this.turned += (scene.game.loop.delta / 1000) * this.spin;
          // The camera may be closer than usual, and then there is room for more detail.
          const dots = this.radius * scene.cameras.main.zoom;
          set('uTurn', this.turned);
          set('uPixel', 1 / dots);
          set('uFine', ramp(dots / sharpnessOf(scene), 30, 90));
          set('uSun', [this.sun.x, this.sun.y]);
          set('uFade', this.fade);
          set('uDark', this.dark);
        },
      },
      place.x,
      place.y,
    );
    this.setRadius(radius);
  }

  setRadius(radius: number): this {
    this.radius = Math.max(radius, 0.5);
    const size = this.radius * 2 * MARBLE_REACH;
    this.shader.setDisplaySize(size, size);
    return this;
  }

  /** Light it from this point on the screen. */
  lightFrom(star: Point): this {
    const x = star.x - this.shader.x;
    const y = star.y - this.shader.y;
    const length = Math.hypot(x, y) || 1;
    this.sun.x = x / length;
    this.sun.y = y / length;
    return this;
  }
}
