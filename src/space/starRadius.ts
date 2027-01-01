import { STAR_MAP } from '../config/tuning';
import { systemOf } from '../data/planets';
import type { Planet } from '../data/types';

/** How big the star of a planet is drawn, seen from there. Bigger stars look bigger. */
export function starRadiusFrom(planet: Planet): number {
  return STAR_MAP.sunSize * systemOf(planet).starRadiusSuns.value ** STAR_MAP.starSizePower * 1.25;
}
