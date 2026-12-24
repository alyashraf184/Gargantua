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
};
