import type { TargetLook } from '../../data/types';
import type { DrawTarget } from '../kit';
import { drawAirFrost } from './airFrost';
import { drawAirSampler } from './airSampler';
import { drawBigNeighbor } from './bigNeighbor';
import { drawBirthdayCake } from './birthdayCake';
import { drawBootCracks } from './bootCracks';
import { drawBullsEye } from './bullsEye';
import { drawCrystals } from './crystals';
import { drawDumbbell } from './dumbbell';
import { drawEasel } from './easel';
import { drawFootprints } from './footprints';
import { drawFrozenGround } from './frozenGround';
import { drawFrozenWave } from './frozenWave';
import { drawFryingPan } from './fryingPan';
import { drawGeyser } from './geyser';
import { drawGiantFootprint } from './giantFootprint';
import { drawGlassChime } from './glassChime';
import { drawGlassSpires } from './glassSpires';
import { drawGlowGarden } from './glowGarden';
import { drawHaze } from './haze';
import { drawIcePole } from './icePole';
import { drawJumpArc } from './jumpArc';
import { drawKiteTree } from './kiteTree';
import { drawLavaSea } from './lavaSea';
import { drawNeighbors } from './neighbors';
import { drawOrbitClock } from './orbitClock';
import { drawOrbitRhythm } from './orbitRhythm';
import { drawOrganPipes } from './organPipes';
import { drawPaintPots } from './paintPots';
import { drawRottenEgg } from './rottenEgg';
import { drawScale } from './scale';
import { drawSkyLanterns } from './skyLanterns';
import { drawSponge } from './sponge';
import { drawStarTarget } from './star';
import { drawStarBite } from './starBite';
import { drawStoneDough } from './stoneDough';
import { drawSunRing } from './sunRing';
import { drawSunset } from './sunset';
import { drawTornBlanket } from './tornBlanket';
import { drawToyVolcano } from './toyVolcano';
import { drawUmbrella } from './umbrella';
import { drawWarmVents } from './warmVents';
import { drawWaterBalls } from './waterBalls';
import { drawWeatherVane } from './weatherVane';
import { drawWindGauge } from './windGauge';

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
  scale: drawScale,
  'wind-gauge': drawWindGauge,
  'air-frost': drawAirFrost,
  'star-bite': drawStarBite,
  'kite-tree': drawKiteTree,
  'birthday-cake': drawBirthdayCake,
  'ice-pole': drawIcePole,
  'water-balls': drawWaterBalls,
  'warm-vents': drawWarmVents,
  'glow-garden': drawGlowGarden,
  'sun-ring': drawSunRing,
  'frying-pan': drawFryingPan,
  'torn-blanket': drawTornBlanket,
  easel: drawEasel,
  'giant-footprint': drawGiantFootprint,
  dumbbell: drawDumbbell,
  'bulls-eye': drawBullsEye,
  sponge: drawSponge,
  'frozen-wave': drawFrozenWave,
  'stone-dough': drawStoneDough,
  'toy-volcano': drawToyVolcano,
  'big-neighbor': drawBigNeighbor,
  umbrella: drawUmbrella,
  'organ-pipes': drawOrganPipes,
  'paint-pots': drawPaintPots,
  'weather-vane': drawWeatherVane,
  'glass-chime': drawGlassChime,
  'rotten-egg': drawRottenEgg,
  'sky-lanterns': drawSkyLanterns,
};
