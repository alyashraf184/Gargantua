import { SONG } from '../data/song';
import type { Recipe } from './effectRecipes';
import type { OpeningSound } from './gameAudio';
import { choir, glass, kalimba, pad, starlight, thump } from './instruments';
import { between, frequencyOf } from './noteMath';

/**
 * The sounds of the opening. For the first half minute there is no music at all, only these. So
 * the silence in the middle is really silent, and the music can begin with the name of the game.
 * Everything fits the key of the main theme, D major.
 */
export const OPENING_RECIPES: Readonly<Record<OpeningSound, Recipe>> = {
  /** Something very big, and very far away from home. It swells, and it goes before the lights do. */
  'deep-hum'(begin) {
    const envelope = { attack: 3.2, hold: 9.5, release: 6 };
    const bed = begin({ dry: 0.8, wet: 0.5 });
    pad(bed, { notes: ['D2', 'A2'], gain: 0.5, brightness: 230, type: 'sawtooth', envelope });
    bed.tone({ frequency: frequencyOf('D2') / 2, gain: 0.3, envelope });
    bed.hiss({ color: 'brown', filter: { type: 'lowpass', frequency: 130 }, gain: 0.5, envelope });
    const far = begin({ dry: 0.2, wet: 0.7 });
    choir(far, ['A3', 'D4', 'E4'], 0.2, { attack: 7, hold: 5, release: 6 });
    starlight(far, { frequency: frequencyOf('A5'), gain: 0.03, delay: 3 }, { attack: 4, hold: 3, release: 5 });
  },

  /** A heavy ship flies right over your head. You feel it before you hear it. */
  'ship-passes'(begin) {
    const near = begin({ dry: 1, wet: 0.35 });
    const away = { attack: 0.55, hold: 0.25, release: 3.8 };
    near.hiss({ color: 'brown', filter: { type: 'lowpass', frequency: 90, glideTo: 420 }, gain: 1.1, envelope: { attack: 1.7, release: 0.9 } });
    near.hiss({ color: 'brown', filter: { type: 'lowpass', frequency: 640, glideTo: 80 }, gain: 1.5, envelope: away, delay: 1.35 });
    near.hiss({ color: 'pink', filter: { type: 'bandpass', frequency: 900, q: 0.8, glideTo: 210 }, gain: 0.3, envelope: away, delay: 1.35 });
    // Like every engine that passes by, it sounds lower as soon as it flies away from you.
    const engine = near.filter({ type: 'lowpass', frequency: 260, q: 0.9 });
    const passing = { attack: 1.7, hold: 0.3, release: 3.6 };
    near.tone({ type: 'sawtooth', frequency: 61, glideTo: 44, gain: 0.42, envelope: passing, into: engine });
    near.tone({ type: 'sawtooth', frequency: 61.7, glideTo: 44.4, gain: 0.34, envelope: passing, into: engine });
    near.tone({ frequency: 43, glideTo: 33, gain: 0.7, envelope: passing });
    // Old plates and loose screws.
    for (let i = 0; i < 7; i++) {
      const pan = between(-0.5, 0.5);
      begin({ pan, dry: 0.7, wet: 0.4 }).tone({
        type: 'triangle',
        frequency: between(620, 1500),
        gain: between(0.012, 0.035),
        envelope: { attack: 0.003, release: 0.12 },
        delay: 1.1 + i * 0.17 + between(0, 0.08),
      });
    }
  },

  /** One of her lights goes on: its own note of the song, and a warm breath below it. */
  'her-light'(begin, { notes }) {
    const { note } = SONG[notes[0] ?? 0];
    const melody = begin({ dry: 0.7, wet: 0.7, echo: 0.3 });
    const frequency = frequencyOf(note);
    kalimba(melody, { frequency, gain: 0.5 });
    glass(melody, { frequency, gain: 0.34 }, 3);
    const envelope = { attack: 0.18, hold: 0.3, release: 2.2 };
    begin({ dry: 0.3, wet: 0.7 }).tone({ type: 'triangle', frequency: frequency / 2, gain: 0.16, envelope });
  },

  /** Far away, somebody pulls a big switch. */
  'light-out'(begin, { strength }) {
    const voice = begin({ dry: 0.6, wet: 0.7 });
    thump(voice, { frequency: 128 - 62 * strength, gain: 0.85 }, 0.24);
    voice.hiss({ color: 'white', filter: { type: 'bandpass', frequency: 1900 - 700 * strength, q: 1.4 }, gain: 0.3, envelope: { attack: 0.001, release: 0.03 } });
    const tired = 330 - 150 * strength;
    voice.tone({ type: 'triangle', frequency: tired, glideTo: tired * 0.5, gain: 0.14, envelope: { attack: 0.01, release: 0.55 } });
  },

  /** Faster and faster, and then, in the middle of it, nothing. */
  rush(begin) {
    const voice = begin({ dry: 0.9, wet: 0.12 });
    const envelope = { attack: 2.25, release: 0.09 };
    voice.hiss({ color: 'pink', filter: { type: 'bandpass', frequency: 130, q: 0.7, glideTo: 2600 }, gain: 1.35, envelope });
    voice.hiss({ color: 'brown', filter: { type: 'lowpass', frequency: 60, glideTo: 380 }, gain: 0.8, envelope });
    const dark = voice.filter({ type: 'lowpass', frequency: 1100, q: 0.6 });
    for (const frequency of [36.7, 55, 55.4]) {
      voice.tone({ type: 'sawtooth', frequency, glideTo: frequency * 4, gain: 0.1, envelope, into: dark });
    }
  },

  /** The sun breaks over the edge, and the game says its name. */
  'title-drop'(begin) {
    const hit = begin({ dry: 1, wet: 0.5 });
    thump(hit, { frequency: 56, gain: 1.25 }, 1.7);
    hit.tone({ frequency: frequencyOf('D2') / 2, gain: 0.75, envelope: { attack: 0.02, hold: 0.9, release: 4.8 } });
    hit.hiss({ color: 'brown', filter: { type: 'lowpass', frequency: 1500, glideTo: 80 }, gain: 1.35, envelope: { attack: 0.008, hold: 0.1, release: 2.8 } });
    hit.hiss({ color: 'white', filter: { type: 'highpass', frequency: 5200 }, gain: 0.07, envelope: { attack: 0.02, release: 3.2 } });
    // Low brass that opens up like the light: first dark, and then wide.
    pad(hit, { notes: ['D2', 'A2', 'D3'], gain: 0.72, brightness: 620, type: 'sawtooth', envelope: { attack: 0.06, hold: 1.3, release: 4.8 } });
    pad(hit, { notes: ['D3', 'F#3', 'A3', 'D4'], gain: 0.42, brightness: 1500, type: 'sawtooth', envelope: { attack: 1.1, hold: 0.7, release: 4.4 } });
    choir(begin({ dry: 0.45, wet: 0.8 }), ['A3', 'D4', 'F#4', 'A4'], 0.5, { attack: 0.5, hold: 1.5, release: 4.6 });
    // The first notes of the main theme: long, short, short, long.
    const bells = begin({ dry: 0.6, wet: 0.7, echo: 0.3 });
    for (const [note, delay, seconds] of [['A4', 0.75, 2], ['D5', 2.1, 1], ['E5', 2.36, 1], ['F#5', 2.62, 4.2]] as const) {
      kalimba(bells, { frequency: frequencyOf(note), gain: 0.3, delay });
      glass(bells, { frequency: frequencyOf(note), gain: 0.34, delay }, seconds);
    }
  },
};
