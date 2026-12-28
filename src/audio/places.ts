import type { Ambience, Ground } from './gameAudio';
import type { Happening } from './happening';
import { bubble, glass } from './instruments';
import { between, frequencyOf, type Note } from './noteMath';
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

/** TRAPPIST-1 g: a wind that never rests, and that whistles through every gap. */
const storm: PlaceRecipe = (begin) => {
  const wind = begin({ dry: 0.8, wet: 0.35 });
  const body = wind.hiss({
    color: 'pink',
    filter: { type: 'bandpass', frequency: 360, q: 0.7 },
    gain: 0.42,
  });
  wind.sway(body.pitch, 160, 7);
  wind.sway(body.loudness, 0.2, 11);
  // Two thin whistles that slide past each other.
  for (const [frequency, seconds, gain] of [[760, 13, 0.1], [1240, 19, 0.06]] as const) {
    const whistle = wind.hiss({ color: 'pink', filter: { type: 'bandpass', frequency, q: 14 }, gain });
    wind.sway(whistle.pitch, frequency * 0.3, seconds);
    wind.sway(whistle.loudness, gain * 0.8, seconds * 0.6);
  }

  return [];
};

/** TRAPPIST-1 f: slow swells against the ice, and drops and creaks from far away. */
const deep: PlaceRecipe = (begin) => {
  const swell = begin({ dry: 0.8, wet: 0.35 });
  const water = swell.hiss({
    color: 'pink',
    filter: { type: 'bandpass', frequency: 330, q: 0.7 },
    gain: 0.32,
  });
  swell.sway(water.pitch, 120, 9);
  swell.sway(water.loudness, 0.2, 6.5);
  const below = swell.hiss({ color: 'brown', filter: { type: 'lowpass', frequency: 140 }, gain: 0.4 });
  swell.sway(below.loudness, 0.22, 15);

  return [
    {
      every: [0.9, 3.4],
      play: (at) => {
        const voice = begin({ at, pan: between(-0.9, 0.9), dry: 0.4, wet: 0.7 });
        bubble(voice, { frequency: between(380, 900), gain: between(0.1, 0.28) });
      },
    },
    {
      // Kilometers of ice that settle a little.
      every: [11, 26],
      play: (at) => {
        const voice = begin({ at, pan: between(-0.7, 0.7), dry: 0.15, wet: 1 });
        const frequency = between(92, 150);
        const envelope = { attack: 0.5, hold: 0.4, release: 1.9 };
        const creak = voice.tone({ type: 'triangle', frequency, glideTo: frequency * 0.72, gain: 0.2, envelope });
        voice.sway(creak.pitch, 7, 0.13);
      },
    },
  ];
};

/**
 * TRAPPIST-1 b: no air, so there is nothing to hear outside. All of this happens
 * inside the suit: its fan, your own breath, and metal that ticks in the heat.
 */
const bare: PlaceRecipe = (begin) => {
  const suit = begin({ dry: 0.9, wet: 0.05 });
  const fan = suit.hiss({ color: 'pink', filter: { type: 'bandpass', frequency: 520, q: 1.6 }, gain: 0.12 });
  suit.sway(fan.pitch, 26, 7);
  const hum = suit.tone({ type: 'triangle', frequency: 98, gain: 0.03 });
  suit.sway(hum.loudness, 0.008, 5);
  // The ground trembles a little. You feel it more than you hear it.
  const ground = suit.hiss({ color: 'brown', filter: { type: 'lowpass', frequency: 120 }, gain: 0.3 });
  suit.sway(ground.loudness, 0.2, 17);

  return [
    {
      every: [4.2, 5.4],
      first: 1.5,
      play: (at) => {
        const breath = begin({ at, dry: 0.7, wet: 0.08 });
        const strength = between(0.7, 1);
        for (const { from, to, gain, delay, envelope } of BREATH) {
          const filter = { type: 'bandpass', frequency: from, q: 1.4, glideTo: to } as const;
          breath.hiss({ color: 'pink', filter, gain: gain * strength, delay, envelope });
        }
      },
    },
    {
      every: [2.5, 9],
      play: (at) => {
        const tick = begin({ at, pan: between(-0.4, 0.4), dry: 0.5, wet: 0.15 });
        const frequency = between(1500, 2600);
        const ticks = Math.round(between(1, 3));
        for (let i = 0; i < ticks; i++) {
          const delay = i * between(0.09, 0.2);
          tick.tone({ type: 'triangle', frequency, gain: 0.05, envelope: { attack: 0.002, release: 0.05 }, delay });
        }
      },
    },
  ];
};

/** In, and slowly out again. The way out is deeper and softer. */
const BREATH = [
  { from: 620, to: 1050, gain: 0.34, delay: 0, envelope: { attack: 0.7, hold: 0.1, release: 0.35 } },
  { from: 760, to: 380, gain: 0.3, delay: 1.5, envelope: { attack: 0.25, hold: 0.2, release: 1.1 } },
] as const;

/** LHS 1140 b: small waves on a quiet shore, and floes that knock against each other. */
const floes: PlaceRecipe = (begin) => {
  const sea = begin({ dry: 0.85, wet: 0.25 });
  const water = sea.hiss({ color: 'pink', filter: { type: 'bandpass', frequency: 460, q: 0.6 }, gain: 0.26 });
  sea.sway(water.pitch, 150, 8);
  sea.sway(water.loudness, 0.14, 5.5);
  const far = sea.hiss({ color: 'brown', filter: { type: 'lowpass', frequency: 170 }, gain: 0.3 });
  sea.sway(far.loudness, 0.16, 13);

  return [
    {
      // A wave runs up the shore and back again.
      every: [3.2, 6.5],
      first: 1,
      play: (at) => {
        const wave = begin({ at, pan: between(-0.7, 0.7), dry: 0.7, wet: 0.3 });
        const strength = between(0.6, 1);
        wave.hiss({
          color: 'pink',
          filter: { type: 'bandpass', frequency: between(700, 1000), q: 0.6, glideTo: 380 },
          gain: 0.42 * strength,
          envelope: { attack: 0.9, hold: 0.1, release: 2.1 },
        });
        wave.hiss({
          color: 'white',
          filter: { type: 'highpass', frequency: 3200 },
          gain: 0.05 * strength,
          envelope: { attack: 0.7, release: 1.6 },
          delay: 0.6,
        });
      },
    },
    {
      // Hollow, like two wooden boats. The second knock is softer.
      every: [5, 14],
      play: (at) => {
        const knock = begin({ at, pan: between(-0.8, 0.8), dry: 0.4, wet: 0.7 });
        const frequency = between(210, 330);
        for (const [delay, gain] of [[0, 0.2], [between(0.16, 0.3), 0.11]] as const) {
          const envelope = { attack: 0.003, release: 0.22 };
          knock.tone({ type: 'sine', frequency, glideTo: frequency * 0.86, gain, envelope, delay });
        }
      },
    },
    {
      every: [2.4, 7],
      play: (at) => {
        const drop = begin({ at, pan: between(-0.9, 0.9), dry: 0.4, wet: 0.5 });
        bubble(drop, { frequency: between(520, 1050), gain: between(0.07, 0.18) });
      },
    },
  ];
};

/** LP 791-18 d: a mountain that growls in its sleep, and hot air that whistles out of cracks. */
const ash: PlaceRecipe = (begin) => {
  const mountain = begin({ dry: 1, wet: 0.2 });
  const growl = mountain.hiss({ color: 'brown', filter: { type: 'lowpass', frequency: 110 }, gain: 0.5 });
  mountain.sway(growl.loudness, 0.34, 14);
  const air = mountain.hiss({ color: 'pink', filter: { type: 'bandpass', frequency: 380, q: 0.8 }, gain: 0.17 });
  mountain.sway(air.pitch, 130, 17);
  mountain.sway(air.loudness, 0.08, 7);

  return [
    {
      // A crack lets off steam.
      every: [4, 9],
      first: 2,
      play: (at) => {
        const steam = begin({ at, pan: between(-0.8, 0.8), dry: 0.5, wet: 0.45 });
        const strength = between(0.5, 1);
        steam.hiss({
          color: 'pink',
          filter: { type: 'bandpass', frequency: between(1500, 2100), q: 1.1, glideTo: 900 },
          gain: 0.2 * strength,
          envelope: { attack: 0.35, hold: 0.3, release: 1.5 },
        });
      },
    },
    {
      // It whistles, like somebody who blows over a bottle.
      every: [7, 16],
      play: (at) => {
        const bottle = begin({ at, pan: between(-0.7, 0.7), dry: 0.25, wet: 0.7 });
        const frequency = [147, 175, 220][Math.floor(between(0, 3))] ?? 147;
        const envelope = { attack: 0.4, hold: 0.5, release: 1.2 };
        bottle.tone({ type: 'sine', frequency, gain: 0.1, envelope });
        bottle.hiss({ color: 'pink', filter: { type: 'bandpass', frequency: frequency * 2, q: 9 }, gain: 0.32, envelope });
      },
    },
    {
      // Small stones roll down somewhere.
      every: [6, 15],
      play: (at) => {
        const stones = begin({ at, pan: between(-0.9, 0.9), dry: 0.4, wet: 0.5 });
        for (let i = 0; i < 5; i++) {
          const frequency = between(300, 560);
          stones.tone({
            type: 'triangle',
            frequency,
            glideTo: frequency * 0.8,
            gain: between(0.04, 0.09) * (1 - i * 0.13),
            envelope: { attack: 0.002, release: 0.06 },
            delay: i * between(0.09, 0.15),
          });
        }
      },
    },
  ];
};

/** What the flying glass sounds like when it rings. All of them fit to the music there. */
const GLASS_NOTES: readonly Note[] = ['B6', 'D7', 'E7', 'F#7', 'A7'];

/** HD 189733 b: a wide, smooth wind, propellers below you, and somewhere always a bit of glass. */
const blue: PlaceRecipe = (begin) => {
  const wind = begin({ dry: 0.8, wet: 0.35 });
  const stream = wind.hiss({
    color: 'pink',
    filter: { type: 'bandpass', frequency: 520, q: 0.6 },
    gain: 0.36,
  });
  wind.sway(stream.pitch, 210, 12);
  wind.sway(stream.loudness, 0.14, 8);
  const depth = wind.hiss({ color: 'brown', filter: { type: 'lowpass', frequency: 170 }, gain: 0.42 });
  wind.sway(depth.loudness, 0.18, 17);
  // The propellers hum on two notes that are nearly the same, so they beat slowly.
  for (const frequency of [73.4, 74.1]) {
    const hum = wind.tone({ type: 'triangle', frequency, gain: 0.05 });
    wind.sway(hum.loudness, 0.02, 10);
  }

  return [
    {
      // A handful of grains rings past you, always from the left to the right.
      every: [2.5, 7],
      first: 1.5,
      play: (at) => {
        const count = Math.floor(between(3, 8));
        for (let i = 0; i < count; i++) {
          const voice = begin({ at, pan: -0.7 + (1.4 * i) / count, dry: 0.3, wet: 0.7 });
          const note = GLASS_NOTES[Math.floor(between(0, GLASS_NOTES.length))] ?? 'D7';
          glass(voice, { frequency: frequencyOf(note), gain: between(0.02, 0.055), delay: i * between(0.05, 0.1) }, 0.5);
        }
      },
    },
    {
      // Something big and slow turns around in the clouds.
      every: [14, 30],
      play: (at) => {
        const voice = begin({ at, pan: between(-0.5, 0.5), dry: 0.2, wet: 0.8 });
        const frequency = between(88, 118);
        voice.tone({ frequency, glideTo: frequency * 0.72, gain: 0.2, envelope: { attack: 0.9, hold: 0.5, release: 2.4 } });
      },
    },
  ];
};

export const PLACES: Readonly<Record<Ground, PlaceRecipe>> = { twilight, ice, lava, storm, deep, bare, floes, ash, blue };

/** In space there is no air, so there is nothing to hear but the music. */
export const hasNature = (place: Ambience): place is Ground => place in PLACES;
