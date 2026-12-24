import { LANDING } from '../config/tuning';
import type { Planet } from '../data/types';
import type { Color, StoneLayer } from './agate';
import { basaltColumns, dunes, flatMiddle, iceRidges, type Outline } from './shapes';
import type { SkyStop } from './sky';

export interface RidgeLook {
  outline: Outline;
  /** Where its base line sits on screen once the ship has landed. */
  y: number;
  /** How fast it moves compared with the ground. Far away things move slowly. */
  nearness: number;
  hazeTop: number;
  hazeBottom: number;
}

/** Everything that makes the sky and the land of one kind of world. */
export interface LandingLook {
  space: { top: string; bottom: string; stars: number };
  air: readonly SkyStop[];
  /** Where it ends up on screen, and the color of the haze around it. */
  star: { x: number; y: number; radius: number; glow: number };
  neighbors: readonly { x: number; y: number; radius: number; color: Color }[];
  /** Another number gives other clouds and other layers in the stone. */
  seed: number;
  /** From far to near. */
  ridges: readonly RidgeLook[];
  ground: Outline;
  layers: readonly StoneLayer[];
  seamColor: Color;
  seamGlow: number;
  fold: number;
  follow: number;
  haze: Color;
  light: Color;
  lightFrom: 'left' | 'right';
  /** The same light, on the edge of the ship. */
  shipLight: number;
  /** The color of dust, frost or embers in the air, and how it moves. */
  motes: { color: number; rise: number; sway: number };
  wisps: { color: number; alpha: number };
  /** What the engine blows off the ground. */
  dust: number;
}

const FLAT = LANDING.flatHalfWidth + 130;

const twilight: LandingLook = {
  space: { top: '#0b0918', bottom: '#2b1638', stars: 230 },
  air: [
    [0, [44, 22, 62], 0], [0.2, [62, 28, 74], 0.6], [0.36, [104, 42, 82], 0.92],
    [0.48, [164, 64, 76], 1], [0.56, [220, 106, 76], 1], [0.61, [248, 162, 102], 1],
    [0.68, [196, 88, 80], 1], [1, [110, 46, 70], 1],
  ],
  star: { x: 930, y: 408, radius: 118, glow: 0xff6a44 },
  neighbors: [],
  seed: 8,
  ridges: [
    { outline: dunes(11, 70, 1.5), y: 470, nearness: 0.13, hazeTop: 0.6, hazeBottom: 0.86 },
    { outline: dunes(23, 84), y: 520, nearness: 0.26, hazeTop: 0.3, hazeBottom: 0.7 },
    { outline: dunes(37, 80, 0.8), y: 566, nearness: 0.52, hazeTop: 0.08, hazeBottom: 0.42 },
  ],
  ground: flatMiddle(dunes(41, 90), FLAT, 20),
  layers: [
    { size: 30, color: [104, 44, 70] }, { size: 11, color: [170, 82, 72], seam: 0.85 },
    { size: 38, color: [88, 36, 68], seam: 0.25 }, { size: 9, color: [206, 116, 86], seam: 0.6 },
    { size: 34, color: [126, 54, 70] }, { size: 20, color: [70, 28, 60], seam: 0.7 },
  ],
  seamColor: [255, 212, 170],
  seamGlow: 0,
  fold: 0.5,
  follow: 0.55,
  haze: [222, 118, 88],
  light: [255, 184, 122],
  lightFrom: 'right',
  shipLight: 0xffa066,
  motes: { color: 0xffc79a, rise: 0, sway: 14 },
  wisps: { color: 0xffa27a, alpha: 0.17 },
  dust: 0xe0987a,
};

const ice: LandingLook = {
  space: { top: '#03040b', bottom: '#0b1026', stars: 520 },
  air: [
    [0, [12, 16, 40], 0], [0.34, [16, 26, 60], 0.3], [0.5, [34, 54, 104], 0.7],
    [0.585, [84, 116, 172], 0.92], [0.62, [140, 164, 208], 1], [0.7, [72, 92, 150], 1],
    [1, [34, 44, 92], 1],
  ],
  star: { x: 285, y: 205, radius: 27, glow: 0xff5c40 },
  neighbors: [
    { x: 905, y: 150, radius: 36, color: [188, 164, 206] },
    { x: 1075, y: 268, radius: 15, color: [214, 176, 150] },
  ],
  seed: 21,
  ridges: [
    { outline: iceRidges(5, 120, 34), y: 474, nearness: 0.13, hazeTop: 0.56, hazeBottom: 0.86 },
    { outline: iceRidges(17, 118, 52), y: 526, nearness: 0.26, hazeTop: 0.28, hazeBottom: 0.7 },
    { outline: iceRidges(29, 96, 74), y: 570, nearness: 0.52, hazeTop: 0.06, hazeBottom: 0.44 },
  ],
  ground: flatMiddle(iceRidges(31, 120, 82), FLAT, 14),
  layers: [
    { size: 26, color: [92, 112, 176] }, { size: 10, color: [168, 176, 226], seam: 0.95 },
    { size: 34, color: [84, 86, 158], seam: 0.35 }, { size: 8, color: [188, 206, 240], seam: 0.7 },
    { size: 30, color: [62, 80, 144] }, { size: 22, color: [116, 108, 186], seam: 0.8 },
  ],
  seamColor: [240, 248, 255],
  seamGlow: 0.1,
  fold: 0.34,
  follow: 0.35,
  haze: [106, 132, 188],
  light: [255, 206, 200],
  lightFrom: 'left',
  shipLight: 0xffa694,
  motes: { color: 0xdbe8ff, rise: -10, sway: 6 },
  wisps: { color: 0x9db8ee, alpha: 0.13 },
  dust: 0xd3e0fb,
};

const lava: LandingLook = {
  space: { top: '#090406', bottom: '#210a0b', stars: 120 },
  air: [
    [0, [30, 9, 12], 0], [0.26, [48, 14, 14], 0.55], [0.42, [96, 28, 16], 0.9],
    [0.54, [176, 66, 22], 1], [0.605, [250, 146, 52], 1], [0.68, [146, 48, 20], 1],
    [1, [46, 15, 15], 1],
  ],
  star: { x: 1010, y: 330, radius: 330, glow: 0xff9030 },
  neighbors: [],
  seed: 34,
  ridges: [
    { outline: iceRidges(7, 130, 58), y: 480, nearness: 0.13, hazeTop: 0.5, hazeBottom: 0.7 },
    { outline: basaltColumns(19, 118, 17), y: 536, nearness: 0.26, hazeTop: 0.2, hazeBottom: 0.5 },
    { outline: basaltColumns(33, 92, 27), y: 578, nearness: 0.52, hazeTop: 0.03, hazeBottom: 0.26 },
  ],
  ground: flatMiddle(basaltColumns(43, 130, 38), FLAT, 10),
  layers: [
    { size: 34, color: [40, 29, 38] }, { size: 26, color: [56, 40, 46], seam: 0.95 },
    { size: 40, color: [30, 22, 32] }, { size: 18, color: [62, 42, 44], seam: 0.6 },
    { size: 36, color: [26, 20, 30] },
  ],
  seamColor: [255, 150, 48],
  seamGlow: 0.9,
  fold: 0.42,
  follow: 0.3,
  haze: [176, 70, 28],
  light: [255, 196, 108],
  lightFrom: 'right',
  shipLight: 0xffc766,
  motes: { color: 0xffa448, rise: 34, sway: 12 },
  wisps: { color: 0xff8a3c, alpha: 0.13 },
  dust: 0x8a6660,
};

export const LANDING_LOOKS: Readonly<Record<Planet['terrain'], LandingLook>> = { twilight, ice, lava };
