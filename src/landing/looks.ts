import { LANDING } from '../config/tuning';
import type { Planet } from '../data/types';
import type { Color, StoneLayer } from './agate';
import { basaltColumns, craters, dunes, flatMiddle, iceRidges, type Outline } from './shapes';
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
  /** Left out where there is none. Then the ship comes down on a deck. */
  ground?: Outline;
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
  /** Thin clouds. Left out where there is no air. */
  wisps?: { color: number; alpha: number };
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

const storm: LandingLook = {
  space: { top: '#050a12', bottom: '#16293a', stars: 260 },
  air: [
    [0, [20, 44, 62], 0], [0.22, [34, 66, 86], 0.6], [0.4, [64, 96, 122], 0.9],
    [0.5, [116, 124, 156], 1], [0.575, [196, 156, 162], 1], [0.615, [244, 190, 158], 1],
    [0.69, [118, 146, 156], 1], [1, [40, 92, 100], 1],
  ],
  star: { x: 905, y: 372, radius: 62, glow: 0xff8058 },
  neighbors: [{ x: 322, y: 176, radius: 17, color: [178, 196, 226] }],
  seed: 55,
  ridges: [
    { outline: dunes(13, 74, 1.8), y: 472, nearness: 0.13, hazeTop: 0.62, hazeBottom: 0.88 },
    { outline: dunes(27, 88, 1.3), y: 524, nearness: 0.26, hazeTop: 0.32, hazeBottom: 0.7 },
    { outline: dunes(39, 78), y: 568, nearness: 0.52, hazeTop: 0.08, hazeBottom: 0.42 },
  ],
  ground: flatMiddle(dunes(47, 96, 1.2), FLAT, 18),
  layers: [
    { size: 26, color: [40, 122, 112] }, { size: 10, color: [140, 206, 178], seam: 0.9 },
    { size: 34, color: [26, 88, 92], seam: 0.3 }, { size: 8, color: [196, 232, 208], seam: 0.6 },
    { size: 30, color: [54, 142, 126] }, { size: 18, color: [82, 84, 140], seam: 0.7 },
  ],
  seamColor: [232, 252, 236],
  seamGlow: 0.05,
  fold: 0.4,
  follow: 0.5,
  haze: [146, 176, 184],
  light: [255, 200, 172],
  lightFrom: 'right',
  shipLight: 0xffb492,
  motes: { color: 0xe8fff2, rise: -4, sway: 26 },
  wisps: { color: 0xcdeee0, alpha: 0.24 },
  dust: 0xd8efe4,
};

const deep: LandingLook = {
  space: { top: '#070a1c', bottom: '#28305c', stars: 300 },
  air: [
    [0, [42, 52, 104], 0], [0.2, [70, 82, 142], 0.6], [0.38, [122, 128, 188], 0.92],
    [0.49, [178, 160, 208], 1], [0.565, [232, 184, 204], 1], [0.61, [255, 214, 192], 1],
    [0.68, [190, 200, 220], 1], [1, [96, 150, 178], 1],
  ],
  star: { x: 352, y: 352, radius: 58, glow: 0xff8a68 },
  neighbors: [
    { x: 1010, y: 150, radius: 19, color: [186, 214, 206] },
    { x: 1128, y: 236, radius: 13, color: [226, 176, 158] },
  ],
  seed: 89,
  ridges: [
    { outline: dunes(15, 60, 1.6), y: 476, nearness: 0.13, hazeTop: 0.66, hazeBottom: 0.9 },
    { outline: iceRidges(21, 84, 74), y: 528, nearness: 0.26, hazeTop: 0.34, hazeBottom: 0.72 },
    { outline: dunes(51, 66), y: 570, nearness: 0.52, hazeTop: 0.1, hazeBottom: 0.44 },
  ],
  ground: flatMiddle(dunes(57, 78, 1.1), FLAT, 18),
  layers: [
    { size: 26, color: [150, 208, 214] }, { size: 10, color: [226, 246, 240], seam: 0.9 },
    { size: 34, color: [118, 166, 206], seam: 0.3 }, { size: 8, color: [208, 198, 240], seam: 0.7 },
    { size: 30, color: [172, 224, 222] }, { size: 20, color: [146, 138, 202], seam: 0.6 },
  ],
  seamColor: [252, 255, 255],
  seamGlow: 0.05,
  fold: 0.38,
  follow: 0.5,
  haze: [198, 196, 222],
  light: [255, 212, 190],
  lightFrom: 'left',
  shipLight: 0xffbc9e,
  motes: { color: 0xf4fbff, rise: -12, sway: 9 },
  wisps: { color: 0xe6e4f8, alpha: 0.2 },
  dust: 0xeef8fa,
};

/** No air: the sky stays black all the way down, and nothing gets hazy. */
const bare: LandingLook = {
  space: { top: '#040309', bottom: '#0b060b', stars: 620 },
  air: [
    [0, [40, 14, 14], 0], [0.5, [52, 18, 16], 0.05], [0.62, [70, 26, 20], 0.12], [1, [40, 18, 18], 0.12],
  ],
  star: { x: 900, y: 262, radius: 138, glow: 0xff5230 },
  neighbors: [{ x: 300, y: 150, radius: 27, color: [214, 176, 142] }],
  seed: 144,
  ridges: [
    { outline: craters(9, 62, 330), y: 478, nearness: 0.13, hazeTop: 0, hazeBottom: 0.1 },
    { outline: iceRidges(25, 90, 66), y: 530, nearness: 0.26, hazeTop: 0, hazeBottom: 0.08 },
    { outline: craters(45, 66, 260), y: 572, nearness: 0.52, hazeTop: 0, hazeBottom: 0.05 },
  ],
  ground: flatMiddle(craters(61, 88, 300), FLAT, 14),
  layers: [
    { size: 28, color: [168, 82, 58] }, { size: 11, color: [226, 201, 172], seam: 0.8 },
    { size: 34, color: [107, 47, 44], seam: 0.3 }, { size: 9, color: [217, 176, 140], seam: 0.6 },
    { size: 30, color: [140, 63, 51] }, { size: 20, color: [60, 33, 38], seam: 0.7 },
  ],
  seamColor: [255, 242, 221],
  seamGlow: 0.05,
  fold: 0.46,
  follow: 0.45,
  haze: [70, 34, 32],
  light: [255, 178, 132],
  lightFrom: 'right',
  shipLight: 0xff9c70,
  motes: { color: 0xffe3c0, rise: 0, sway: 0 },
  dust: 0xe8d0b2,
};

const floes: LandingLook = {
  space: { top: '#07101f', bottom: '#1f4a66', stars: 240 },
  air: [
    [0, [30, 76, 104], 0], [0.18, [62, 126, 156], 0.6], [0.34, [120, 164, 194], 0.92],
    [0.46, [188, 172, 200], 1], [0.55, [242, 182, 178], 1], [0.61, [255, 214, 186], 1],
    [0.68, [196, 222, 222], 1], [1, [96, 178, 190], 1],
  ],
  star: { x: 388, y: 206, radius: 64, glow: 0xffa27c },
  neighbors: [{ x: 1010, y: 168, radius: 5, color: [232, 214, 206] }],
  seed: 233,
  ridges: [
    { outline: iceRidges(17, 58, 120), y: 474, nearness: 0.13, hazeTop: 0.62, hazeBottom: 0.88 },
    { outline: iceRidges(33, 76, 92), y: 526, nearness: 0.26, hazeTop: 0.3, hazeBottom: 0.68 },
    { outline: dunes(63, 62), y: 570, nearness: 0.52, hazeTop: 0.08, hazeBottom: 0.4 },
  ],
  ground: flatMiddle(dunes(71, 84, 1.1), FLAT, 18),
  layers: [
    { size: 26, color: [250, 228, 216] }, { size: 11, color: [255, 180, 160], seam: 0.8 },
    { size: 32, color: [240, 250, 248], seam: 0.3 }, { size: 9, color: [142, 212, 210], seam: 0.7 },
    { size: 30, color: [255, 206, 190] }, { size: 18, color: [226, 122, 124], seam: 0.6 },
  ],
  seamColor: [255, 255, 255],
  seamGlow: 0.05,
  fold: 0.4,
  follow: 0.5,
  haze: [226, 206, 210],
  light: [255, 224, 196],
  lightFrom: 'left',
  shipLight: 0xffc8a6,
  motes: { color: 0xffffff, rise: 6, sway: 16 },
  wisps: { color: 0xfff0ea, alpha: 0.2 },
  dust: 0xf6fbfb,
};

const ash: LandingLook = {
  space: { top: '#0c0814', bottom: '#33203a', stars: 180 },
  air: [
    [0, [46, 30, 60], 0], [0.18, [74, 46, 78], 0.6], [0.34, [124, 66, 84], 0.92],
    [0.46, [184, 96, 74], 1], [0.55, [230, 150, 76], 1], [0.61, [248, 204, 112], 1],
    [0.68, [176, 104, 82], 1], [1, [88, 58, 76], 1],
  ],
  star: { x: 946, y: 318, radius: 84, glow: 0xff8a48 },
  neighbors: [{ x: 306, y: 150, radius: 24, color: [214, 176, 150] }],
  seed: 251,
  ridges: [
    { outline: dunes(19, 116, 0.7), y: 482, nearness: 0.13, hazeTop: 0.56, hazeBottom: 0.86 },
    { outline: craters(37, 92, 260), y: 532, nearness: 0.26, hazeTop: 0.3, hazeBottom: 0.66 },
    { outline: dunes(67, 74, 0.8), y: 572, nearness: 0.52, hazeTop: 0.08, hazeBottom: 0.38 },
  ],
  ground: flatMiddle(dunes(83, 90, 0.9), FLAT, 18),
  layers: [
    { size: 30, color: [92, 76, 90] }, { size: 10, color: [226, 176, 78], seam: 0.8 },
    { size: 34, color: [68, 56, 72], seam: 0.4 }, { size: 12, color: [172, 94, 60], seam: 0.7 },
    { size: 32, color: [108, 88, 98] }, { size: 20, color: [52, 42, 58], seam: 0.6 },
  ],
  seamColor: [255, 158, 70],
  seamGlow: 0.35,
  fold: 0.5,
  follow: 0.5,
  haze: [214, 138, 92],
  light: [255, 200, 128],
  lightFrom: 'right',
  shipLight: 0xffb468,
  motes: { color: 0xe6d3c4, rise: -10, sway: 16 },
  wisps: { color: 0x6a5262, alpha: 0.26 },
  dust: 0xa8949a,
};

const blue: LandingLook = {
  space: { top: '#040818', bottom: '#122a72', stars: 170 },
  air: [
    [0, [14, 34, 104], 0], [0.18, [24, 62, 158], 0.6], [0.34, [44, 104, 208], 0.92],
    [0.46, [92, 156, 236], 1], [0.55, [168, 208, 248], 1], [0.61, [255, 236, 206], 1],
    [0.68, [104, 164, 236], 1], [1, [20, 52, 146], 1],
  ],
  star: { x: 330, y: 214, radius: 104, glow: 0xffe2b0 },
  neighbors: [],
  seed: 277,
  // There is no land. These are banks of clouds.
  ridges: [
    { outline: dunes(29, 58, 0.8), y: 480, nearness: 0.13, hazeTop: 0.9, hazeBottom: 0.98 },
    { outline: dunes(41, 74, 0.9), y: 534, nearness: 0.26, hazeTop: 0.74, hazeBottom: 0.92 },
    { outline: dunes(73, 70, 1.1), y: 592, nearness: 0.52, hazeTop: 0.56, hazeBottom: 0.84 },
  ],
  layers: [
    { size: 28, color: [58, 122, 214] }, { size: 11, color: [190, 232, 252], seam: 0.8 },
    { size: 34, color: [34, 82, 178], seam: 0.4 }, { size: 9, color: [238, 250, 255], seam: 0.6 },
    { size: 30, color: [82, 152, 230] }, { size: 20, color: [22, 54, 138], seam: 0.7 },
  ],
  seamColor: [255, 255, 255],
  seamGlow: 0.15,
  fold: 0.6,
  follow: 0.4,
  haze: [70, 128, 222],
  light: [255, 240, 212],
  lightFrom: 'left',
  shipLight: 0xffe8c0,
  motes: { color: 0xe6f8ff, rise: 0, sway: 60 },
  wisps: { color: 0xd8ecff, alpha: 0.34 },
  dust: 0xd6ecfb,
};

export const LANDING_LOOKS: Readonly<Record<Planet['terrain'], LandingLook>> = {
  twilight,
  ice,
  lava,
  storm,
  deep,
  bare,
  floes,
  ash,
  blue,
};
