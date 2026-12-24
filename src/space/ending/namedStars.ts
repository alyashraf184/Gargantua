import { SYSTEMS } from '../../data/planets';
import type { StarSystem } from '../../data/types';
import { formatDistance } from '../../logic/format';
import type { Point } from '../../logic/lens';
import { starColor, type Rgb } from '../../logic/starColor';

/** A real star that waits behind the dark circle until the very end. */
export interface NamedStar extends Point {
  name: string;
  /** A few words under the name. Only things that were really measured. */
  about: string;
  color: Rgb;
  size: number;
  /** On which side of the star its label goes. */
  labelSide: 'left' | 'right';
}

function systemById(id: string): StarSystem {
  const system = SYSTEMS.find((candidate) => candidate.id === id);
  if (!system) throw new Error(`The ending needs the star system "${id}".`);
  return system;
}

const trappist = systemById('trappist-1');
const cancri = systemById('55-cancri');

/**
 * Their places in this picture are ours, and the game says so. The stars
 * themselves are real, and so are the temperatures their colors come from.
 */
export const NAMED_STARS: readonly NamedStar[] = [
  {
    name: 'The Sun',
    about: 'our own star',
    color: starColor(5772),
    x: 575,
    y: 262,
    size: 4.6,
    labelSide: 'left',
  },
  {
    name: trappist.name,
    about: `${formatDistance(trappist.distanceLightYears.value)} from Earth`,
    color: starColor(trappist.starTemperatureK.value),
    x: 752,
    y: 336,
    size: 5.2,
    labelSide: 'right',
  },
  {
    name: cancri.name,
    about: `${formatDistance(cancri.distanceLightYears.value)} from Earth`,
    color: starColor(cancri.starTemperatureK.value),
    x: 588,
    y: 462,
    size: 5.4,
    labelSide: 'left',
  },
];
