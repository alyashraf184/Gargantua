import type { Planet } from '../../data/types';
import type { ArtKit, WorldArt } from '../kit';
import { createAsh } from './ash';
import { createBare } from './bare';
import { createBlue } from './blue';
import { createDeep } from './deep';
import { createFloes } from './floes';
import { createIce } from './ice';
import { createLava } from './lava';
import { createStorm } from './storm';
import { createTwilight } from './twilight';

/** Which scenery belongs to which `terrain` in the planet data. */
export const CREATE_WORLD: Readonly<Record<Planet['terrain'], (kit: ArtKit) => WorldArt>> = {
  twilight: createTwilight,
  ice: createIce,
  lava: createLava,
  storm: createStorm,
  deep: createDeep,
  bare: createBare,
  floes: createFloes,
  ash: createAsh,
  blue: createBlue,
};
