import type { Planet } from '../../data/types';
import { ICE_VENT } from '../fountain';
import type { BrittleLook } from './brittleArt';
import type { GeyserLook } from './geyserArt';

/** The colors of the imagined creatures on one kind of world. */
export interface CreatureLook {
  /** Bands of the shell, from the rim to the heart. */
  shell: readonly string[];
  outline: string;
  /** Eyes and everything that glows. */
  light: string;
  /** Where the starlight touches the shell. */
  shine: string;
}

/** Banded like a cut agate, just like the stones they live between. */
export const CREATURE_LOOKS: Readonly<Record<Planet['terrain'], CreatureLook>> = {
  twilight: {
    shell: ['#5a2348', '#a8434a', '#3b1a3e', '#e27a45', '#ffc58c', '#84364e'],
    outline: '#1f0f22',
    light: '#ffe2a0',
    shine: '#ffb27a',
  },
  ice: {
    shell: ['#24406e', '#5b93bd', '#1a2750', '#a4d6e8', '#eefaff', '#41719c'],
    outline: '#0d1630',
    light: '#aef4ff',
    shine: '#ffb39a',
  },
  lava: {
    shell: ['#2b141c', '#6d2420', '#170c12', '#d9531f', '#ffb04a', '#431a1c'],
    outline: '#0c0608',
    light: '#ffdf7a',
    shine: '#ffcf8a',
  },
  storm: {
    shell: ['#4a3f86', '#8f7cd0', '#332b66', '#c9b8f2', '#f6efff', '#6656a8'],
    outline: '#160f33',
    light: '#fff0a8',
    shine: '#ffc9a6',
  },
  deep: {
    shell: ['#3d3180', '#7c62c4', '#261b56', '#5fcfc6', '#e6fff8', '#5748a4'],
    outline: '#0f0b2c',
    light: '#b4ffe4',
    shine: '#ffd2ba',
  },
  bare: {
    shell: ['#6b2f2c', '#c97a52', '#3c2126', '#e2c9ac', '#fff2dd', '#a8523a'],
    outline: '#1a0b12',
    light: '#ffe9b0',
    shine: '#ffc79a',
  },
  floes: {
    shell: ['#1f6f7c', '#4fb6b4', '#154a5e', '#ff9c86', '#ffe6d6', '#2f8f96'],
    outline: '#0b2a3a',
    light: '#fff3b8',
    shine: '#ffcdb0',
  },
  ash: {
    shell: ['#5a4a58', '#c4703c', '#372c3c', '#f0c552', '#ffe9ae', '#8a4a3c'],
    outline: '#1c1420',
    light: '#ffd76a',
    shine: '#ffb878',
  },
  // Warm like old copper, so that everybody sees them in front of all this blue.
  blue: {
    shell: ['#a4513c', '#f0a45c', '#6e2f3c', '#ffd9a0', '#c96f48', '#4a2036'],
    outline: '#1a0f2c',
    light: '#fff0a8',
    shine: '#bfe6ff',
  },
};

/** Fish in a turquoise sea need other colors than everybody else there: dark blue, coral and cream. */
export const LEAPER_LOOKS: Readonly<Partial<Record<Planet['terrain'], CreatureLook>>> = {
  floes: {
    shell: ['#1f2f66', '#e8606a', '#ffd9c4', '#ff9c86', '#fff1e4', '#e8606a'],
    outline: '#0d1a3c',
    light: '#fff3b8',
    shine: '#ffcdb0',
  },
};

/** Thin platforms are pale and see-through, so that nobody mistakes them for good ground. */
export const BRITTLE_LOOKS: Readonly<Record<Planet['terrain'], BrittleLook>> = {
  twilight: { top: '#ffd9ae', bottom: '#b3664e', edge: '#fff0d8', crack: '#5a2348', outline: '#4a1d3c' },
  ice: { top: '#f4fdff', bottom: '#8cc9ec', edge: '#ffffff', crack: '#2b5f96', outline: '#1d3f73' },
  lava: { top: '#7d5148', bottom: '#33191d', edge: '#ff9a4a', crack: '#ffd257', outline: '#1a0b10' },
  storm: { top: '#e8f7ee', bottom: '#7fc0ac', edge: '#ffffff', crack: '#1c5a58', outline: '#174b52' },
  deep: { top: '#f4fdfb', bottom: '#5f9dc4', edge: '#ffffff', crack: '#2f5a8c', outline: '#25406f' },
  bare: { top: '#f3e3cd', bottom: '#b98464', edge: '#fff6e6', crack: '#6b2f2c', outline: '#4a1f22' },
  floes: { top: '#ffffff', bottom: '#4b9fba', edge: '#ffffff', crack: '#1c6a85', outline: '#0f4a6b' },
  ash: { top: '#cbb9ae', bottom: '#6e5a62', edge: '#fff0c4', crack: '#ff8a3a', outline: '#35242f' },
  blue: { top: '#eafcff', bottom: '#8ccbe8', edge: '#ffffff', crack: '#1c4a9a', outline: '#173a7c' },
};

export const ICE_GEYSER: GeyserLook = {
  vent: ICE_VENT,
  drops: ['#ffffff', '#d8f1ff', '#a9dcf7'],
  glow: 0xc4ecff,
};
