import type { Planet } from '../../data/types';
import type { ArtKit, WorldArt } from '../kit';
import { createIce } from './ice';
import { createLava } from './lava';
import { createTwilight } from './twilight';

/** Which scenery belongs to which `terrain` in the planet data. */
export const CREATE_WORLD: Readonly<Record<Planet['terrain'], (kit: ArtKit) => WorldArt>> = {
  twilight: createTwilight,
  ice: createIce,
  lava: createLava,
};
