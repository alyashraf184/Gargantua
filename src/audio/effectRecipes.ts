import { SONG } from '../data/song';
import { ADVENTURE_RECIPES } from './adventureRecipes';
import { GROUND_CONTACT } from './footsteps';
import type { Ground, Sound } from './gameAudio';
import { choir, glass, kalimba, pad, starlight, thump } from './instruments';
import { between, frequencyOf, frequencyOfKey, pick, pickOther, shiftByCents, type Note } from './noteMath';
import { TUNES } from './tunes';
import type { Placement, Voice } from './voice';

/** What a recipe may need to know about the moment. */
export interface Moment {
  strength: number;
  ground: Ground;
  /**
   * The piano keys that fit the music right now, from low to high. See music/ladder.ts.
   * `frequencyOfKey` turns a key into a pitch.
   */
  ladder: readonly number[];
  /** The notes of the song that are known so far, by number. */
  notes: readonly number[];
}

export type Recipe = (begin: (placement?: Placement) => Voice, moment: Moment) => void;

/** Nothing in nature sounds exactly the same twice, so every note is a bit off. */
function around(note: Note, cents = 12): number {
  return shiftByCents(frequencyOf(note), between(-cents, cents));
}

/** Mira does not sing high and low. She only uses this many notes of the ladder. */
const VOICE_NOTES = 5;

/** Remembered, so two scans in a row never sound the same. */
let lastRun: readonly Note[] | null = null;

export const RECIPES: Readonly<Record<Sound, Recipe>> = {
  ...ADVENTURE_RECIPES,

  click(begin) {
    const voice = begin({ wet: 0.06 });
    const frequency = between(920, 1040);
    const body = { attack: 0.002, release: 0.05 };
    voice.tone({ frequency, glideTo: frequency * 0.7, gain: 0.8, envelope: body });
    const tip = { attack: 0.001, release: 0.02 };
    voice.tone({ frequency: frequency * 2.4, gain: 0.15, envelope: tip });
  },

  open(begin) {
    const voice = begin({ dry: 0.8, wet: 0.3 });
    kalimba(voice, { frequency: around('A4'), gain: 0.6 });
    kalimba(voice, { frequency: around('E5'), gain: 0.5, delay: 0.075 });
  },

  close(begin) {
    const voice = begin({ dry: 0.8, wet: 0.3 });
    kalimba(voice, { frequency: around('E5'), gain: 0.45 });
    kalimba(voice, { frequency: around('A4'), gain: 0.55, delay: 0.075 });
  },

  step(begin, { ground }) {
    const voice = begin({ pan: between(-0.12, 0.12), wet: 0.05 });
    GROUND_CONTACT[ground](voice, between(0.3, 0.42));
  },

  jump(begin, { ground }) {
    const voice = begin({ wet: 0.12 });
    GROUND_CONTACT[ground](voice, 0.35);
    // Air rushing past the suit.
    voice.hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: 420, q: 0.9, glideTo: 1100 },
      gain: 0.4,
      envelope: { attack: 0.07, release: 0.28 },
    });
    const frequency = between(170, 190);
    const envelope = { attack: 0.03, release: 0.2 };
    voice.tone({ frequency, glideTo: frequency * 1.6, gain: 0.25, envelope });
  },

  land(begin, { ground, strength }) {
    const voice = begin({ wet: 0.1 + 0.12 * strength });
    GROUND_CONTACT[ground](voice, 0.4 + 0.6 * strength);
    thump(voice, { frequency: between(82, 92), gain: 0.9 * strength }, 0.2 + 0.25 * strength);
  },

  'scan-done'(begin, { ground }) {
    const { scanRuns, scanChord } = TUNES[ground];
    const notes = pickOther(scanRuns, lastRun);
    lastRun = notes;
    const run = begin({ dry: 0.8, wet: 0.55, echo: 0.4 });
    notes.forEach((note, i) => {
      const frequency = around(note, 4);
      const isLast = i === notes.length - 1;
      kalimba(run, { frequency, gain: 0.42, delay: i * 0.085 });
      glass(run, { frequency, gain: 0.3, delay: i * 0.085 }, isLast ? 3.2 : 1.4);
    });
    // Something warm underneath makes it feel like a small gift.
    const warmth = begin({ dry: 0.8, wet: 0.4 });
    const envelope = { attack: 0.12, hold: 0.25, release: 1.8 };
    pad(warmth, { notes: scanChord, gain: 0.6, brightness: 900, envelope });
    // And a few glints that float away.
    for (let i = 0; i < 4; i++) {
      const glint = begin({ pan: between(-0.8, 0.8), dry: 0.3, wet: 0.7 });
      const delay = between(0.35, 0.9);
      const frequency = around(pick<Note>(['A6', 'D7', 'E7', 'A7']), 8);
      starlight(glint, { frequency, gain: 0.07, delay }, { attack: 0.02, release: 0.7 });
    }
  },

  'planet-complete'(begin, { ground }) {
    const { planetTune, planetChords } = TUNES[ground];
    const [first, home] = planetChords;
    const melody = begin({ dry: 0.8, wet: 0.5, echo: 0.3 });
    for (const [note, delay] of planetTune) {
      kalimba(melody, { frequency: around(note, 4), gain: 0.5, delay });
    }
    glass(melody, { frequency: frequencyOf('D6'), gain: 0.16, delay: 2.1 }, 4);

    const chords = begin({ dry: 0.7, wet: 0.5 });
    const swell = { attack: 0.5, hold: 0.7, release: 1.8 };
    pad(chords, { notes: first, gain: 0.6, brightness: 1000, envelope: swell });
    const rest = { attack: 0.6, hold: 1, release: 3.4 };
    pad(chords, { notes: home, gain: 0.7, brightness: 1200, envelope: rest, delay: 1.7 });
  },

  'reality-on'(begin) {
    const veil = begin({ dry: 0.6, wet: 0.6 });
    const envelope = { attack: 0.5, hold: 0.1, release: 1.1 };
    veil.hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: 380, q: 1.6, glideTo: 3400 },
      gain: 0.8,
      envelope,
    });
    for (const note of ['D4', 'A4', 'E5'] as const) {
      const frequency = around(note, 8);
      veil.tone({ frequency, glideTo: frequency * 1.5, gain: 0.12, envelope });
    }
    glass(veil, { frequency: frequencyOf('E6'), gain: 0.16, delay: 0.6 }, 2.5);
  },

  'reality-off'(begin) {
    const veil = begin({ dry: 0.6, wet: 0.5 });
    const envelope = { attack: 0.15, hold: 0.1, release: 0.9 };
    veil.hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: 2800, q: 1.4, glideTo: 320 },
      gain: 0.7,
      envelope,
    });
    for (const note of ['A4', 'D5'] as const) {
      const frequency = around(note, 8);
      veil.tone({ frequency, glideTo: frequency / 1.5, gain: 0.14, envelope });
    }
  },

  /** Two soft, falling notes. They ask you to look at the suit, nothing more. */
  'suit-warning'(begin) {
    const voice = begin({ dry: 0.8, wet: 0.3 });
    const envelope = { attack: 0.03, hold: 0.06, release: 0.4 };
    for (const [note, delay] of [['A4', 0], ['E4', 0.3]] as const) {
      const frequency = around(note, 8);
      voice.tone({ frequency, gain: 0.5, envelope, delay });
      voice.tone({ type: 'triangle', frequency: frequency * 2, gain: 0.12, envelope, delay });
    }
  },

  'back-to-ship'(begin, { ground }) {
    const lift = begin({ dry: 0.7, wet: 0.5 });
    lift.hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: 1500, q: 0.8, glideTo: 260 },
      gain: 0.7,
      envelope: { attack: 0.35, hold: 0.1, release: 1.2 },
    });
    const home = begin({ dry: 0.7, wet: 0.5, echo: 0.2 });
    TUNES[ground].wayBack.forEach((note, i) => {
      kalimba(home, { frequency: around(note, 4), gain: 0.4, delay: 0.1 + i * 0.3 });
    });
    const envelope = { attack: 0.5, hold: 0.5, release: 2 };
    pad(home, { notes: ['D3', 'A3'], gain: 0.6, brightness: 700, envelope });
  },

  /** As long as the flight: it swells up, and lets go before arrival. */
  travel(begin) {
    const wind = begin({ dry: 0.8, wet: 0.4 });
    wind.hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: 170, q: 0.8, glideTo: 1500 },
      gain: 2.2,
      envelope: { attack: 1.5, hold: 0.4, release: 2 },
    });
    const engine = begin({ dry: 0.9, wet: 0.2 });
    const envelope = { attack: 1, hold: 0.8, release: 2.2 };
    engine.tone({ type: 'triangle', frequency: 55, glideTo: 110, gain: 0.55, envelope });
    engine.tone({ type: 'triangle', frequency: 82.5, glideTo: 165.8, gain: 0.3, envelope });
    for (const [note, delay] of [['A5', 1.4], ['D6', 1.9], ['E6', 2.4]] as const) {
      const star = begin({ pan: between(-0.6, 0.6), dry: 0.3, wet: 0.7, echo: 0.3 });
      const twinkle = { attack: 0.6, release: 1.8 };
      starlight(star, { frequency: frequencyOf(note), gain: 0.12, delay }, twinkle);
    }
  },

  touchdown(begin, { ground, strength }) {
    const voice = begin({ wet: 0.2 });
    const weight = 0.5 + 0.5 * strength;
    GROUND_CONTACT[ground](voice, 0.7 * weight);
    thump(voice, { frequency: 96, gain: weight }, 0.45);
    // The legs of the lander let out their air.
    voice.hiss({
      color: 'white',
      filter: { type: 'bandpass', frequency: 3200, q: 0.6, glideTo: 1400 },
      gain: 0.18,
      envelope: { attack: 0.08, release: 0.8 },
      delay: 0.25,
    });
    const arrived = begin({ dry: 0.7, wet: 0.5, echo: 0.25 });
    kalimba(arrived, { frequency: frequencyOf('D4'), gain: 0.4, delay: 0.55 });
    kalimba(arrived, { frequency: frequencyOf('A4'), gain: 0.4, delay: 0.8 });
  },

  bump(begin, { strength }) {
    const voice = begin({ wet: 0.12 });
    const weight = 0.2 + 0.8 * strength;
    thump(voice, { frequency: between(105, 120), gain: 0.9 * weight }, 0.2);
    voice.hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: 520, q: 0.8, glideTo: 260 },
      gain: 3 * weight,
      envelope: { attack: 0.004, release: 0.12 },
    });
  },

  /** Low, quiet and curious: it bends upward, like a question. */
  'star-map-secret'(begin) {
    const voice = begin({ dry: 0.7, wet: 0.7 });
    const envelope = { attack: 0.9, hold: 0.3, release: 2.6 };
    for (const [note, gain] of [['D2', 0.5], ['D3', 0.4], ['A3', 0.2]] as const) {
      const frequency = frequencyOf(note);
      voice.tone({ frequency, glideTo: frequency * 1.19, gain, envelope });
    }
  },

  /** One glass note for one stone. Every stone has its own. */
  stone(begin, { ground, strength }) {
    const notes = TUNES[ground].victory;
    const [note] = notes[Math.round(strength * (notes.length - 1))] ?? notes[0]!;
    const voice = begin({ dry: 0.6, wet: 0.7, echo: 0.3 });
    glass(voice, { frequency: around(note, 4), gain: 0.5 }, 3.4);
    pad(voice, { notes: TUNES[ground].scanChord, gain: 0.3, brightness: 700, envelope: { attack: 0.3, hold: 0.3, release: 2 } });
  },

  /** Every light has its own note. A silent light leaves a gap, so everybody hears what is missing. */
  'miras-song'(begin, { notes }) {
    const melody = begin({ dry: 0.75, wet: 0.6, echo: 0.35 });
    const far = begin({ dry: 0.2, wet: 0.7 });
    for (const [i, index] of notes.entries()) {
      const { note, at } = SONG[index];
      const isLast = i === notes.length - 1;
      kalimba(melody, { frequency: around(note, 3), gain: 0.55, delay: at });
      glass(melody, { frequency: frequencyOf(note), gain: 0.32, delay: at }, isLast ? 3.4 : 1.5);
      // The more of them are awake, the more it sounds like many voices.
      const envelope = { attack: 0.12, hold: 0.1, release: isLast ? 2.4 : 0.8 };
      far.tone({ frequency: frequencyOf(note) / 2, gain: 0.05 + notes.length * 0.012, envelope, delay: at });
    }
  },

  /** A small, round "oh" for every word she says, on a note that fits the music. */
  'mira-speaks'(begin, { ladder }) {
    const voice = begin({ dry: 0.7, wet: 0.35 });
    // The ladder is made for bells, and a voice is an octave lower.
    const frequency = frequencyOfKey(pick(ladder.slice(0, VOICE_NOTES)) - 12);
    // This is the shape of her mouth. It is a bit different for every word.
    const mouth = voice.filter({ type: 'bandpass', frequency: between(480, 760), q: 0.9 });
    const envelope = { attack: 0.025, hold: 0.03, release: 0.14 };
    voice.tone({ type: 'triangle', frequency: frequency * 0.96, glideTo: frequency, gain: 0.8, envelope, into: mouth });
  },

  /** One deep breath, for the most important moment of the game. */
  'name-appears'(begin) {
    const envelope = { attack: 2.2, hold: 0.6, release: 5 };
    const swell = begin({ dry: 0.8, wet: 0.6 });
    const notes: Note[] = ['D2', 'A2', 'D3'];
    pad(swell, { notes, gain: 0.9, brightness: 460, type: 'sawtooth', envelope });
    swell.tone({ frequency: frequencyOf('D2'), gain: 0.4, envelope });
    choir(begin({ dry: 0.4, wet: 0.7 }), ['D3', 'A3', 'D4'], 0.35, envelope);
  },
};
