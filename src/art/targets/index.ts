import type { TargetLook } from '../../data/types';
import type { DrawTarget } from '../kit';
import { drawAirSampler } from './airSampler';
import { drawBootCracks } from './bootCracks';
import { drawCrystals } from './crystals';
import { drawFootprints } from './footprints';
import { drawFrozenGround } from './frozenGround';
import { drawGeyser } from './geyser';
import { drawGlassSpires } from './glassSpires';
import { drawHaze } from './haze';
import { drawJumpArc } from './jumpArc';
import { drawLavaSea } from './lavaSea';
import { drawNeighbors } from './neighbors';
import { drawOrbitClock } from './orbitClock';
import { drawOrbitRhythm } from './orbitRhythm';
import { drawStarTarget } from './star';
import { drawSunset } from './sunset';

/** Which picture belongs to which `look` in the planet data. */
export const DRAW_TARGET: Readonly<Record<TargetLook, DrawTarget>> = {
  star: drawStarTarget,
  footprints: drawFootprints,
  sunset: drawSunset,
  'air-sampler': drawAirSampler,
  crystals: drawCrystals,
  'jump-arc': drawJumpArc,
  neighbors: drawNeighbors,
  'orbit-rhythm': drawOrbitRhythm,
  'frozen-ground': drawFrozenGround,
  geyser: drawGeyser,
  'orbit-clock': drawOrbitClock,
  'boot-cracks': drawBootCracks,
  'lava-sea': drawLavaSea,
  haze: drawHaze,
  'glass-spires': drawGlassSpires,
};
