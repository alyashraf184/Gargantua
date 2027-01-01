import { SONG } from '../data/song';
import { OPENING } from '../data/story';
import { BREATH, lineSeconds } from './talk';

/**
 * The beginning of the game, as a plan: what is said, which of the nine lights are on, and
 * where the big moments are. All times are in seconds. logic/voyage.ts moves the camera.
 */

/** Before the first word, there is only the sunrise, and her ship right above your head. */
const BEFORE = 3.4;
/** After a line, it can be quiet for a while. Number 2 shows all nine lights, and number 3 is the dark. */
const QUIET_AFTER = [BREATH, 3.3, 1.2, 0.9] as const;
/** The big name stays for this long at the end. */
const TITLE_SECONDS = 6.4;
/** After her machines are named, the camera leaves the first planet. */
const LIGHTS_AFTER = 0.9;
/** The lights go on in the rhythm of her song, only slower. */
const SLOWER = 1.75;
/** Her lights go out one after the other, from the last one to the first. */
const GOES_OUT = { after: 1.15, every: 0.34 };
/** The first light comes back, and blinks. */
export const BLINKS = [0.6, 2] as const;
/** The camera does not wait for the second one. */
const RUSH = { after: 1.5, before: 0.55 };

const STARTS = OPENING.map((_, index) =>
  OPENING.slice(0, index).reduce((sum, line, i) => sum + lineSeconds(line) + QUIET_AFTER[i], BEFORE),
);
const [, SHE_BUILDS, SHE_IS_SILENT, IT_BLINKS] = STARTS;

/** When each of the nine lights goes on. */
export const LIGHTS_AT: readonly number[] = SONG.map(({ at }) => SHE_BUILDS + LIGHTS_AFTER + at * SLOWER);
/** When the last light is out. From here on, there is no sound at all. */
export const DARK_AT = SHE_IS_SILENT + GOES_OUT.after + (SONG.length - 1) * GOES_OUT.every;
export const BLINKS_AT: readonly number[] = BLINKS.map((after) => IT_BLINKS + after);
/** The name of the game. */
export const TITLE_AT = IT_BLINKS + lineSeconds(OPENING[3]) + QUIET_AFTER[3];
export const OPENING_SECONDS = TITLE_AT + TITLE_SECONDS;
/** The camera flies to the light that blinks, and is there just before the sun rises. */
export const RUSH_FROM = IT_BLINKS + RUSH.after;
export const RUSH_TO = TITLE_AT - RUSH.before;

/** What is said at this moment. Undefined between two lines. */
export function lineAt(age: number): string | undefined {
  const index = STARTS.filter((start) => age >= start).length - 1;
  const line = index < 0 ? undefined : OPENING[index];
  return line !== undefined && age < STARTS[index] + lineSeconds(line) ? line : undefined;
}

/** When this light goes out. */
export const goesOutAt = (index: number): number => SHE_IS_SILENT + GOES_OUT.after + (SONG.length - 1 - index) * GOES_OUT.every;

/** The numbers of the lights that are on. */
export function lightsAt(age: number): Set<number> {
  const on = SONG.map((_, index) => index).filter((index) => {
    if (index === 0 && age >= BLINKS_AT[0]) return true;
    return age >= LIGHTS_AT[index] && age < goesOutAt(index);
  });
  return new Set(on);
}

/** How long a light needs to go on, and to go out. */
const GLOWS = { on: 0.16, out: 0.5 };
/** A light that has just come on is brighter for a moment. */
const FLASH = { extra: 1.6, seconds: 0.55 };

/** How bright one of the lights is. 1 is normal, and a flash is more than that. */
export function glowAt(index: number, age: number): number {
  const flash = (since: number): number => (since < 0 ? 0 : Math.min(1, since / GLOWS.on) * (1 + FLASH.extra * Math.exp(-since / FLASH.seconds)));
  const first = flash(age - LIGHTS_AT[index]) * Math.exp(-Math.max(0, age - goesOutAt(index)) / (GLOWS.out / 3));
  if (index > 0 || age < BLINKS_AT[0]) return first;
  // Tired after forty years: it blinks, it goes out, and then it stays.
  const [once, twice] = BLINKS_AT;
  return age < twice ? flash(age - once) * Math.exp(-Math.max(0, age - once - 0.25) / 0.2) : flash(age - twice);
}
