import type { Ground } from './gameAudio';
import type { Happening } from './happening';
import { bubble } from './instruments';
import { between } from './noteMath';
import type { Placement, Voice } from './voice';

/** Makes a new sound that belongs to the place and fades together with it. */
type Begin = (placement?: Placement) => Voice;

/**
 * The sounds of nature under the music. A recipe starts everything that sounds
 * all the time, and returns what happens now and then.
 */
type PlaceRecipe = (begin: Begin) => readonly Happening[];

/** TRAPPIST-1 e: a soft breeze that comes and goes. */
const twilight: PlaceRecipe = (begin) => {
  const breeze = begin({ dry: 0.8, wet: 0.2 });
  const wind = breeze.hiss({
    color: 'pink',
    filter: { type: 'bandpass', frequency: 420, q: 0.8 },
    gain: 0.3,
  });
  breeze.sway(wind.pitch, 170, 13);
  breeze.sway(wind.loudness, 0.16, 9);
  breeze.sway(breeze.output.gain, 0.35, 31);

  return [];
};

/** TRAPPIST-1 h: a thin, cold wind. */
const ice: PlaceRecipe = (begin) => {
  const wind = begin({ dry: 0.6, wet: 0.4 });
  const high = wind.hiss({
    color: 'pink',
    filter: { type: 'bandpass', frequency: 1050, q: 5 },
    gain: 0.12,
  });
  wind.sway(high.pitch, 380, 17);
  wind.sway(high.loudness, 0.08, 11);
  const low = wind.hiss({
    color: 'pink',
    filter: { type: 'bandpass', frequency: 420, q: 2.5 },
    gain: 0.1,
  });
  wind.sway(low.pitch, 120, 26);
  wind.sway(low.loudness, 0.06, 19);

  return [];
};

/** 55 Cancri e: a deep rumble and slow bubbles. */
const lava: PlaceRecipe = (begin) => {
  const rumble = begin({ dry: 1, wet: 0.1 });
  // Two deep layers that swell at different times, so it keeps rolling.
  for (const [frequency, seconds] of [[130, 12], [75, 19]]) {
    const filter = { type: 'lowpass', frequency } as const;
    const deep = rumble.hiss({ color: 'brown', filter, gain: 0.55 });
    rumble.sway(deep.loudness, 0.35, seconds);
  }
  // Small speakers cannot play the deep part, so there is a higher one as well.
  const near = rumble.hiss({
    color: 'brown',
    filter: { type: 'bandpass', frequency: 260, q: 0.9 },
    gain: 0.4,
  });
  rumble.sway(near.pitch, 80, 17);
  rumble.sway(near.loudness, 0.2, 7);

  return [
    {
      every: [0.5, 2.6],
      play: (at) => {
        const voice = begin({ at, pan: between(-0.8, 0.8), dry: 0.6, wet: 0.35 });
        bubble(voice, { frequency: between(130, 310), gain: between(0.15, 0.5) });
      },
    },
  ];
};

export const PLACES: Readonly<Record<Ground, PlaceRecipe>> = { twilight, ice, lava };
