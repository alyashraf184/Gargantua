import type { AgateLook } from '../art/agate';
import type { SongLight } from '../art/singingStones';
import type { Planet } from '../data/types';

/** What floats around on the way to one kind of world. */
export interface FlightLook {
  /** What Reality View calls the rocks. */
  rockName: string;
  rock: AgateLook;
  /** How dark the side is that looks away from the star, from 0 to 1. */
  night: number;
  /** The singing stones between two legs. */
  stone: AgateLook;
  song: SongLight;
}

/** The star is far ahead, on the right. That is where all light comes from. */
const AHEAD = { x: 1, y: -0.3 };

const ROCK: Omit<AgateLook, 'seed' | 'layers' | 'seam' | 'seamGlow' | 'crust' | 'deep' | 'light'> = {
  thickness: [2.5, 12],
  // Nothing lies on top of a rock that has no top.
  crustDepth: 0,
  rim: 5,
  crumble: 0,
  deepAt: 420,
  waves: { height: 26, width: 95 },
  across: 0.72,
};

/** The singing stones look like the ones on the ground. */
const STONE: typeof ROCK = { ...ROCK, across: 0, deepAt: 170, waves: { height: 13, width: 80 } };

export const FLIGHT_LOOKS: Readonly<Record<Planet['terrain'], FlightLook>> = {
  twilight: {
    rockName: 'Space rock',
    rock: {
      ...ROCK,
      seed: 'crumb belt',
      layers: ['#8a4046', '#c9764f', '#6b3044', '#e6a26c', '#7d3f4b', '#f5cc9c', '#5c2a3e'],
      seam: '#ffe6bd',
      seamGlow: 0.1,
      crust: '#8a4046',
      deep: '#3a1a30',
      light: { color: '#ffbf8a', ...AHEAD, strength: 1 },
    },
    stone: {
      ...STONE,
      seed: 'belt stones',
      layers: ['#7a3a42', '#9c5246', '#5c2b3c', '#b8744f', '#6b3644', '#e0a878', '#4f2636'],
      seam: '#ffd7a4',
      seamGlow: 0.15,
      crust: '#7a3a42',
      deep: '#2a1226',
      light: { color: '#ffb27a', ...AHEAD, strength: 0.7 },
    },
    night: 0.88,
    song: { seam: '#ffd08a', body: '#7a3418' },
  },
  ice: {
    rockName: 'Ice rock',
    rock: {
      ...ROCK,
      seed: 'snowballs',
      layers: ['#4a7db4', '#a5d4f0', '#33609c', '#d8f2ff', '#6ba3d2', '#f6fdff', '#41719c'],
      seam: '#ffffff',
      seamGlow: 0.1,
      crust: '#4a7db4',
      deep: '#1d3a6b',
      light: { color: '#ffc3a8', ...AHEAD, strength: 0.75 },
    },
    stone: {
      ...STONE,
      seed: 'belt stones',
      layers: ['#2f5485', '#5b93bd', '#24406e', '#8cc0dc', '#3b6694', '#cfeaf4', '#1f3866'],
      seam: '#eafcff',
      seamGlow: 0.15,
      crust: '#2f5485',
      deep: '#121f42',
      light: { color: '#ffb39a', ...AHEAD, strength: 0.7 },
    },
    night: 0.78,
    song: { seam: '#9ff2ff', body: '#1d5570' },
  },
  lava: {
    rockName: 'Hot rock',
    rock: {
      ...ROCK,
      seed: 'sparks',
      layers: ['#4a262a', '#7a382c', '#38191f', '#96492f', '#54292c', '#2c1319'],
      seam: '#ffab4a',
      seamGlow: 0.9,
      crust: '#4a262a',
      deep: '#1c0b10',
      light: { color: '#ffe0ae', ...AHEAD, strength: 0.95 },
    },
    stone: {
      ...STONE,
      seed: 'belt stones',
      layers: ['#32181d', '#4c2523', '#241015', '#6b3428', '#3a1d20'],
      seam: '#ff9a4a',
      seamGlow: 0.3,
      crust: '#32181d',
      deep: '#120709',
      light: { color: '#ffd9a0', ...AHEAD, strength: 0.7 },
    },
    night: 0.6,
    song: { seam: '#ffc45a', body: '#7a2a0c' },
  },
  storm: {
    rockName: 'Dusty rock',
    rock: {
      ...ROCK,
      seed: 'wind stones',
      layers: ['#3f8f80', '#a3dcc0', '#26686a', '#d6f3e0', '#5a8fa0', '#efe6ff', '#33777a'],
      seam: '#f3fff4',
      seamGlow: 0.1,
      crust: '#3f8f80',
      deep: '#0f3440',
      light: { color: '#ffc7a6', ...AHEAD, strength: 0.85 },
    },
    stone: {
      ...STONE,
      seed: 'belt stones',
      layers: ['#2a6a68', '#58b09a', '#1c4a50', '#8fd3b8', '#3c8a84', '#d6f3e0', '#1a3f4a'],
      seam: '#e8fff0',
      seamGlow: 0.15,
      crust: '#2a6a68',
      deep: '#0b2430',
      light: { color: '#ffb99a', ...AHEAD, strength: 0.7 },
    },
    night: 0.82,
    song: { seam: '#b6ffd8', body: '#1c5f58' },
  },
  deep: {
    rockName: 'Ice pearl',
    rock: {
      ...ROCK,
      seed: 'ice pearls',
      layers: ['#7fc6cc', '#e4f8f2', '#8f9ad6', '#cdeeea', '#b9a8e6', '#f6fffc', '#5f9fbe'],
      seam: '#ffffff',
      seamGlow: 0.12,
      crust: '#7fc6cc',
      deep: '#24427a',
      light: { color: '#ffcdb4', ...AHEAD, strength: 0.8 },
    },
    stone: {
      ...STONE,
      seed: 'belt stones',
      layers: ['#3f7f98', '#8fcfd0', '#2c5580', '#c9ece6', '#6a68b4', '#e9e2fb', '#27466f'],
      seam: '#f2fffb',
      seamGlow: 0.15,
      crust: '#3f7f98',
      deep: '#0f1f45',
      light: { color: '#ffc0a6', ...AHEAD, strength: 0.7 },
    },
    night: 0.8,
    song: { seam: '#a4fff0', body: '#1f6a86' },
  },
  bare: {
    rockName: 'Baked rock',
    rock: {
      ...ROCK,
      seed: 'baked rocks',
      layers: ['#a8523a', '#e2c9ac', '#6b2f2c', '#c97a52', '#f0dcc2', '#8c3f33', '#4a2529'],
      seam: '#fff2dd',
      seamGlow: 0.1,
      crust: '#a8523a',
      deep: '#2a1018',
      light: { color: '#ffb488', ...AHEAD, strength: 1 },
    },
    stone: {
      ...STONE,
      seed: 'belt stones',
      layers: ['#6b2f2c', '#a8523a', '#4a2529', '#d09a74', '#5c2a2c', '#ecd6ba', '#38191f'],
      seam: '#fff2dd',
      seamGlow: 0.15,
      crust: '#6b2f2c',
      deep: '#1a0b12',
      light: { color: '#ffa878', ...AHEAD, strength: 0.75 },
    },
    // Without air, the dark side is really dark.
    night: 0.95,
    song: { seam: '#ffd3a0', body: '#8a2f1a' },
  },
  floes: {
    rockName: 'Sea stone',
    rock: {
      ...ROCK,
      seed: 'sea stones',
      layers: ['#3f9ea6', '#ffe3d4', '#23748a', '#ff9f8c', '#8fdcd6', '#fff6ee', '#1d5a74'],
      seam: '#ffffff',
      seamGlow: 0.12,
      crust: '#3f9ea6',
      deep: '#123a52',
      light: { color: '#ffd2b4', ...AHEAD, strength: 0.9 },
    },
    stone: {
      ...STONE,
      seed: 'belt stones',
      layers: ['#2f95a0', '#8fdcd6', '#1f7488', '#ffc4b0', '#4fb8b8', '#ffeee2', '#17566e'],
      seam: '#fffaf0',
      seamGlow: 0.15,
      crust: '#2f95a0',
      deep: '#0e3043',
      light: { color: '#ffc6a8', ...AHEAD, strength: 0.7 },
    },
    night: 0.82,
    song: { seam: '#fff0b4', body: '#1f7a8c' },
  },
  ash: {
    rockName: 'Lava bomb',
    rock: {
      ...ROCK,
      seed: 'lava bombs',
      layers: ['#5a4a58', '#a8603c', '#3c3142', '#d99a48', '#6e5a62', '#2c2433', '#84503c'],
      seam: '#ffb04a',
      seamGlow: 0.5,
      crust: '#5a4a58',
      deep: '#1c1420',
      light: { color: '#ffd09a', ...AHEAD, strength: 0.85 },
    },
    stone: {
      ...STONE,
      seed: 'belt stones',
      layers: ['#463a4a', '#7a5548', '#352b3a', '#a8794a', '#5a4a58', '#2a2230'],
      seam: '#ffd27a',
      seamGlow: 0.2,
      crust: '#463a4a',
      deep: '#150f1a',
      light: { color: '#ffc08a', ...AHEAD, strength: 0.7 },
    },
    night: 0.7,
    song: { seam: '#ffe08a', body: '#8a4a24' },
  },
  blue: {
    rockName: 'Blue glass',
    rock: {
      ...ROCK,
      seed: 'blue glass',
      layers: ['#2f6fd0', '#8fd6ff', '#1d3f9a', '#dff6ff', '#4a94e0', '#17307a', '#f2b27a'],
      seam: '#ffffff',
      seamGlow: 0.25,
      crust: '#3f7fd8',
      deep: '#0c1c52',
      light: { color: '#fff0d0', ...AHEAD, strength: 0.95 },
    },
    stone: {
      ...STONE,
      seed: 'blue belt stones',
      layers: ['#2a4488', '#5a8cc8', '#1a2a62', '#a8d4f0', '#33559c', '#101c48'],
      seam: '#d8f4ff',
      seamGlow: 0.12,
      crust: '#2f4c90',
      deep: '#081236',
      light: { color: '#ffe6bc', ...AHEAD, strength: 0.75 },
    },
    night: 0.76,
    song: { seam: '#ffffff', body: '#2456b8' },
  },
};
