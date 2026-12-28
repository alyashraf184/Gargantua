import type { Planet } from '../data/types';
import type { StarLook } from './star';

/** What the star looks like from each kind of world, on the ground and while landing. */
export const STAR_LOOKS: Readonly<Record<Planet['terrain'], Omit<StarLook, 'radius'>>> = {
  twilight: {
    middle: '#ffbb7a',
    edge: '#ec4f30',
    glow: '#ff7f48',
    glowStrength: 0.9,
    spots: 0.7,
    texture: 1,
  },
  ice: {
    middle: '#ffb27a',
    edge: '#e8452e',
    glow: '#ff6a48',
    glowStrength: 0.75,
    spots: 0.6,
    texture: 1,
  },
  lava: {
    middle: '#fffdf4',
    edge: '#ffcf86',
    glow: '#ff8f50',
    glowStrength: 0.75,
    spots: 0.12,
    texture: 0.3,
  },
  storm: {
    middle: '#ffbe8a',
    edge: '#e95a40',
    glow: '#ff8a66',
    glowStrength: 0.85,
    spots: 0.65,
    texture: 1,
  },
  deep: {
    middle: '#ffc393',
    edge: '#ee6148',
    glow: '#ff8f74',
    glowStrength: 0.8,
    spots: 0.65,
    texture: 1,
  },
  // Without air in between, its edge is sharp, and its glow is small.
  bare: {
    middle: '#ffa468',
    edge: '#dd3f26',
    glow: '#ff5c34',
    glowStrength: 0.55,
    spots: 0.85,
    texture: 1,
  },
  floes: {
    // Its sky is the brightest of all, so it has to shine even more.
    middle: '#fff4d2',
    edge: '#ffa468',
    glow: '#ffa070',
    glowStrength: 0.95,
    spots: 0.15,
    texture: 0.25,
  },
  ash: {
    // Seen through a lot of dust.
    middle: '#ffe9a8',
    edge: '#ff7a3c',
    glow: '#ff8a48',
    glowStrength: 0.85,
    spots: 0.45,
    texture: 0.4,
  },
  blue: {
    // Hotter than all the red dwarfs, so it is nearly white.
    middle: '#fffaf0',
    edge: '#ffd08a',
    glow: '#ffe0b0',
    glowStrength: 0.9,
    spots: 0.3,
    texture: 0.2,
  },
};
