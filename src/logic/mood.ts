import { NO_MOOD, type Mood } from '../audio/gameAudio';
import type { Planet } from '../data/types';
import { countFound, type Scans } from './progress';
import { countAwake } from './stones';

/** What the music has to know about a planet: how much of it you have found. */
export function moodOf(planet: Planet, scans: Scans, stones: ReadonlySet<string>): Mood {
  return {
    ...NO_MOOD,
    discoveries: countFound(planet, scans) / planet.targets.length,
    stones: countAwake(planet, stones) / planet.layout.stones.length,
  };
}
