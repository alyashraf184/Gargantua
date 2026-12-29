import { SYSTEMS } from '../../data/planets';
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

/** A star that the player has visited. Its name, distance and color come from the data. */
function visited(id: string, place: Pick<NamedStar, 'x' | 'y' | 'size' | 'labelSide'>): NamedStar {
  const system = SYSTEMS.find((candidate) => candidate.id === id);
  if (!system) throw new Error(`The ending needs the star system "${id}".`);
  return {
    name: system.name,
    about: `${formatDistance(system.distanceLightYears.value)} from Earth`,
    color: starColor(system.starTemperatureK.value),
    ...place,
  };
}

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
    y: 250,
    size: 4.6,
    labelSide: 'left',
  },
  visited('trappist-1', { x: 762, y: 344, size: 5.2, labelSide: 'right' }),
  visited('55-cancri', { x: 592, y: 474, size: 5.4, labelSide: 'left' }),
  visited('lhs-1140', { x: 704, y: 236, size: 4.8, labelSide: 'right' }),
  visited('lp-791-18', { x: 690, y: 452, size: 4.6, labelSide: 'right' }),
  visited('hd-189733', { x: 498, y: 364, size: 5, labelSide: 'left' }),
];
