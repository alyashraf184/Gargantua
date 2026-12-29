import { STAR_MAP } from '../config/tuning';
import { systemOf } from '../data/planets';
import type { Planet } from '../data/types';
import type { Point } from '../logic/lens';

/** Where everything ends up at the end of every trip, just before the landing begins. */
export const ARRIVAL: Readonly<{ star: Point; planet: Point; planetRadius: number }> = {
  star: { x: 792, y: 148 },
  planet: { x: 1052, y: 452 },
  planetRadius: 262,
};

/** How big the star of a planet is drawn from there. Bigger stars look bigger. */
export function starRadiusFrom(planet: Planet): number {
  return STAR_MAP.sunSize * systemOf(planet).starRadiusSuns.value ** STAR_MAP.starSizePower * 1.25;
}
