import { SONG } from '../data/song';
import { OPENING } from '../data/story';
import { BREATH, lineSeconds } from './talk';

/**
 * The first half minute of the game, as a plan: what is said, which of the nine lights
 * are on, and where Mira is. All times are in seconds.
 */

/** The picture comes first, and then the words. */
const BEFORE = 1.2;
/** The big name of the quest stays for this long at the end. */
const TITLE_SECONDS = 3.6;
/** After her machines are named, her ship begins to fly from place to place. */
const FLIES_AFTER = 1.1;
/** Her lights go out one after the other, from the last one to the first. */
const GOES_OUT = { after: 0.7, every: 0.34 };
/** The first light comes back, and blinks. */
export const BLINKS = [0.5, 1.9] as const;

const STARTS = OPENING.map((_, index) =>
  OPENING.slice(0, index).reduce((sum, line) => sum + lineSeconds(line) + BREATH, BEFORE),
);
const [, SHE_BUILDS, SHE_IS_SILENT, IT_BLINKS] = STARTS;

/** When her ship comes into the picture. */
const APPEARS = 0.8;
/** When the first note of her song sounds. */
export const SONG_BEGINS = SHE_BUILDS + FLIES_AFTER;
export const BLINKS_AT = BLINKS.map((after) => IT_BLINKS + after);
export const TITLE_AT = IT_BLINKS + lineSeconds(OPENING[3]) + BREATH;
export const OPENING_SECONDS = TITLE_AT + TITLE_SECONDS;

/** What is said at this moment. Undefined between two lines. */
export function lineAt(age: number): string | undefined {
  const index = STARTS.filter((start) => age >= start).length - 1;
  const line = index < 0 ? undefined : OPENING[index];
  return line !== undefined && age < STARTS[index] + lineSeconds(line) ? line : undefined;
}

/** The numbers of the lights that are on. */
export function lightsAt(age: number): Set<number> {
  const on = SONG.map((_, index) => index).filter((index) => {
    if (index === 0 && age >= BLINKS_AT[0]) return true;
    const goesOut = SHE_IS_SILENT + GOES_OUT.after + (SONG.length - 1 - index) * GOES_OUT.every;
    return age >= SONG_BEGINS + SONG[index].at && age < goesOut;
  });
  return new Set(on);
}

/** How far Mira has come: 0 is the first light, 1 the second one, and so on. Below 0 she is on her way there. */
export function journeyAt(age: number): number {
  const passed = age - SONG_BEGINS;
  if (passed < 0) return passed / (SONG_BEGINS - APPEARS);
  const last = SONG.length - 1;
  const index = SONG.filter(({ at }) => passed >= at).length - 1;
  if (index === last) return last + (passed - SONG[last].at) / 0.8;
  const [from, to] = [SONG[index].at, SONG[index + 1].at];
  return index + (passed - from) / (to - from);
}
