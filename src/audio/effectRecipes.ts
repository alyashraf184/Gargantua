import { SONG } from '../data/song';
import { ADVENTURE_RECIPES } from './adventureRecipes';
import { GROUND_CONTACT } from './footsteps';
import type { Ground, Sound } from './gameAudio';
import { choir, glass, kalimba, pad, starlight, thump } from './instruments';
import { between, frequencyOf, frequencyOfKey, pick, pickOther, shiftByCents, type Note } from './noteMath';
import { stepOf } from './music/ladder';
import { OPENING_RECIPES } from './openingRecipes';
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
  /** How many days the year of a planet has. */
  year: number;
}

/** The outermost planet of TRAPPIST-1 gets the lowest string of a guitar in the key of the map. */
const LONGEST_NOTE = { frequency: frequencyOf('D3'), year: 18.773 };
const HIGHEST_NOTE = frequencyOf('C7');
/** The notes that fit the music of the map, counted from D. */
const MAP_NOTES = [0, 2, 4, 7, 9, 12];

/**
 * Half the year means twice the pitch, and then we take the closest note that fits the
 * music. For TRAPPIST-1 that changes very little: its planets really are in tune.
 */
export function noteOfYear(year: number): number {
  const steps = 12 * Math.log2(LONGEST_NOTE.year / year);
  const octave = Math.floor(steps / 12);
  const within = steps - octave * 12;
  const closest = MAP_NOTES.reduce((best, note) => (Math.abs(note - within) < Math.abs(best - within) ? note : best));
  const frequency = LONGEST_NOTE.frequency * 2 ** (octave + closest / 12);
  // A year of 18 hours would be a whistle. One octave less is still the highest note of all.
  return frequency > HIGHEST_NOTE ? frequency / 2 : frequency;
}

export type Recipe = (begin: (placement?: Placement) => Voice, moment: Moment) => void;

/** Nothing in nature sounds exactly the same twice, so every note is a bit off. */
function around(note: Note, cents = 12): number {
  return shiftByCents(frequencyOf(note), between(-cents, cents));
}

/** The brightest note of a brushed crystal. Its overtones are many times higher. */
const HIGHEST_TINKLE = frequencyOf('C7');

/** Lima does not sing high and low. She only uses this many notes of the ladder. */
const VOICE_NOTES = 5;

/** Remembered, so two scans in a row never sound the same. */
let lastRun: readonly Note[] | null = null;

export const RECIPES: Readonly<Record<Sound, Recipe>> = {
  ...ADVENTURE_RECIPES,
  ...OPENING_RECIPES,

  click(begin) {
    const voice = begin({ wet: 0.06 });
    const frequency = between(920, 1040);
    const body = { attack: 0.002, release: 0.05 };
    voice.tone({ frequency, glideTo: frequency * 0.7, gain: 0.8, envelope: body });
    const tip = { attack: 0.001, release: 0.02 };
    voice.tone({ frequency: frequency * 2.4, gain: 0.15, envelope: tip });
  },

  /** A fingertip on glass. It is so short and soft that you feel it more than you hear it. */
  hover(begin, { strength, ladder }) {
    const voice = begin({ dry: 0.7, wet: 0.35 });
    const frequency = frequencyOfKey(stepOf(ladder, strength));
    voice.tone({ frequency, gain: 0.5, envelope: { attack: 0.003, release: 0.09 } });
    voice.tone({ frequency: frequency * 2.32, gain: 0.12, envelope: { attack: 0.002, release: 0.04 } });
  },

  /** A wrench on metal: a short knock, and a small ring that fits the music. */
  tap(begin, { ladder }) {
    const voice = begin({ dry: 0.85, wet: 0.25 });
    const note = frequencyOfKey(stepOf(ladder, between(0.25, 0.6)));
    thump(voice, { frequency: between(170, 200), gain: 0.35 }, 0.07);
    voice.hiss({ color: 'white', filter: { type: 'bandpass', frequency: between(2300, 2900), q: 3 }, gain: 0.5, envelope: { attack: 0.001, release: 0.03 } });
    voice.tone({ type: 'triangle', frequency: note * 2, gain: 0.2, envelope: { attack: 0.002, release: 0.14 } });
    voice.tone({ frequency: note * 5.4 > 7000 ? note * 2.7 : note * 5.4, gain: 0.05, envelope: { attack: 0.001, release: 0.07 } });
  },

  /** Air escapes softly, and a small door falls shut. */
  hatch(begin) {
    const voice = begin({ dry: 0.85, wet: 0.3 });
    voice.hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: 1500, q: 0.8, glideTo: 420 },
      gain: 0.9,
      envelope: { attack: 0.04, hold: 0.1, release: 0.3 },
    });
    thump(voice, { frequency: 104, gain: 0.55, delay: 0.38 }, 0.16);
  },

  /** Two small clicks of an old camera, and the picture is yours. */
  shutter(begin, { ladder }) {
    const voice = begin({ dry: 0.9, wet: 0.15 });
    for (const [delay, frequency, gain] of [[0, 2600, 1.5], [0.075, 1700, 1.2]] as const) {
      voice.hiss({ color: 'white', filter: { type: 'bandpass', frequency, q: 2.2 }, gain, envelope: { attack: 0.002, release: 0.028 }, delay });
      voice.tone({ type: 'triangle', frequency: frequency / 9, gain: 0.35, envelope: { attack: 0.002, release: 0.04 }, delay });
    }
    const far = begin({ dry: 0.4, wet: 0.5 });
    kalimba(far, { frequency: frequencyOfKey(stepOf(ladder, 0.7)), gain: 0.3, delay: 0.2 });
    kalimba(far, { frequency: frequencyOfKey(stepOf(ladder, 0.95)), gain: 0.26, delay: 0.3 });
  },

  /** Grass whispers. Crystals answer with one tiny note that fits the music. */
  rustle(begin, { strength, ladder }) {
    const voice = begin({ dry: 0.8, wet: 0.3 });
    if (strength > 0.5) {
      const note = frequencyOfKey(stepOf(ladder, 0.5 + Math.random() * 0.5));
      // As high as glass, but not so high that only dogs would hear it.
      const high = note > HIGHEST_TINKLE / 2 ? note : note * 2;
      kalimba(voice, { frequency: Math.min(HIGHEST_TINKLE, high), gain: 0.3 });
      kalimba(voice, { frequency: Math.min(HIGHEST_TINKLE, high * 1.5), gain: 0.1, delay: 0.03 });
      return;
    }
    for (const delay of [0, 0.07]) {
      voice.hiss({
        color: 'pink',
        filter: { type: 'bandpass', frequency: between(1500, 2600), q: 0.8, glideTo: 900 },
        gain: delay ? 0.5 : 0.85,
        envelope: { attack: 0.025, release: 0.13 },
        delay,
      });
    }
  },

  /** Many small wings, all at once, and then farther and farther away. */
  flutter(begin) {
    const voice = begin({ dry: 0.75, wet: 0.35 });
    for (let i = 0; i < 9; i++) {
      voice.hiss({
        color: 'pink',
        filter: { type: 'bandpass', frequency: between(520, 980), q: 1.1 },
        gain: 1.5 * (1 - i / 10),
        envelope: { attack: 0.012, release: 0.05 },
        delay: i * 0.058 + Math.random() * 0.014,
      });
    }
  },

  /** "Eep!" */
  squeak(begin) {
    const voice = begin({ dry: 0.8, wet: 0.25 });
    const pitch = between(820, 1080);
    voice.tone({ frequency: pitch, glideTo: pitch * 1.5, gain: 0.42, envelope: { attack: 0.008, hold: 0.02, release: 0.06 } });
    voice.tone({ frequency: pitch * 1.32, glideTo: pitch * 1.75, gain: 0.3, envelope: { attack: 0.006, release: 0.06 }, delay: 0.09 });
  },

  /** A soft little "pip" for every hop. */
  hop(begin) {
    const voice = begin({ dry: 0.8, wet: 0.2 });
    const pitch = between(330, 430);
    voice.tone({ frequency: pitch, glideTo: pitch * 1.45, gain: 0.4, envelope: { attack: 0.006, release: 0.075 } });
  },

  /** One soft stroke on a singing bowl. */
  orbit(begin, { year }) {
    const near = begin({ dry: 0.6, wet: 0.5, echo: 0.2 });
    const frequency = noteOfYear(year);
    glass(near, { frequency, gain: 0.5 }, 1.7);
    kalimba(near, { frequency: frequency * 2, gain: 0.16 });
    // Small loudspeakers cannot play very low notes, so the next octave helps.
    if (frequency < 260) glass(near, { frequency: frequency * 2, gain: 0.3 }, 1.4);
  },

  /** Up for on, and down for off. */
  toggle(begin, { strength, ladder }) {
    const voice = begin({ dry: 0.8, wet: 0.25 });
    const [low, high] = [stepOf(ladder, 0.25), stepOf(ladder, 0.6)].map(frequencyOfKey);
    const [first, second] = strength > 0.5 ? [low, high] : [high, low];
    kalimba(voice, { frequency: first, gain: 0.4 });
    kalimba(voice, { frequency: second, gain: 0.5, delay: 0.06 });
  },

  /** Thick paper, turned with one finger. */
  page(begin) {
    const voice = begin({ pan: between(-0.15, 0.15), wet: 0.12 });
    voice.hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: between(1500, 1900), q: 0.8, glideTo: 640 },
      gain: 0.9,
      envelope: { attack: 0.03, release: 0.15 },
    });
    voice.hiss({
      color: 'white',
      filter: { type: 'bandpass', frequency: 3600, q: 1.4 },
      gain: 0.2,
      envelope: { attack: 0.01, release: 0.05 },
      delay: 0.09,
    });
  },

  /** Three taps with a small hammer, and then it shines. */
  built(begin, { ladder }) {
    const hammer = begin({ wet: 0.14 });
    [0, 0.13, 0.26].forEach((delay, i) => {
      const frequency = between(1750, 1950) + i * 160;
      const envelope = { attack: 0.001, release: 0.07 };
      hammer.tone({ frequency, gain: 0.34, envelope, delay });
      hammer.tone({ frequency: frequency * 1.48, gain: 0.16, envelope, delay });
      thump(hammer, { frequency: 150, gain: 0.35, delay }, 0.07);
    });
    const shine = begin({ dry: 0.8, wet: 0.5, echo: 0.3 });
    [0.1, 0.35, 0.6, 0.95].forEach((height, i) => {
      const frequency = frequencyOfKey(stepOf(ladder, height));
      kalimba(shine, { frequency, gain: 0.45, delay: 0.46 + i * 0.08 });
      glass(shine, { frequency, gain: 0.3, delay: 0.46 + i * 0.08 }, i === 3 ? 3 : 1.2);
    });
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
  'limas-song'(begin, { notes }) {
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

  /** A lid, a bit of water, and a small flame that catches. Then the kettle begins to hum. */
  kettle(begin, { ladder }) {
    const close = begin({ dry: 0.85, wet: 0.2 });
    for (const [delay, frequency, gain] of [[0, 1480, 0.34], [0.03, 2210, 0.16], [0.24, 1180, 0.2]] as const) {
      close.tone({ frequency, glideTo: frequency * 0.985, gain, envelope: { attack: 0.002, release: 0.16 }, delay });
    }
    // Water that runs into metal sounds higher the fuller it gets.
    for (let i = 0; i < 7; i++) {
      const pitch = 360 + i * 46 + between(-20, 20);
      close.tone({ frequency: pitch, glideTo: pitch * 1.35, gain: 0.13, envelope: { attack: 0.008, release: 0.06 }, delay: 0.42 + i * 0.075 });
    }
    close.hiss({ color: 'pink', filter: { type: 'bandpass', frequency: 1900, q: 0.7, glideTo: 2600 }, gain: 0.34, envelope: { attack: 0.08, hold: 0.36, release: 0.2 }, delay: 0.4 });
    close.hiss({ color: 'brown', filter: { type: 'lowpass', frequency: 420, glideTo: 180 }, gain: 1.5, envelope: { attack: 0.03, release: 0.42 }, delay: 1.12 });
    const far = begin({ dry: 0.3, wet: 0.5 });
    far.tone({ frequency: frequencyOfKey(stepOf(ladder, 0.2)), gain: 0.1, envelope: { attack: 0.9, hold: 0.5, release: 1.8 }, delay: 1.5 });
  },

  /** A soft knock on wood, and one glass note that waits for the next one. */
  'give-back'(begin, { strength, ladder }) {
    const voice = begin({ dry: 0.75, wet: 0.5, echo: 0.2 });
    thump(voice, { frequency: 190, gain: 0.35 }, 0.09);
    const frequency = frequencyOfKey(stepOf(ladder, strength));
    kalimba(voice, { frequency, gain: 0.5, delay: 0.03 });
    glass(voice, { frequency, gain: 0.3, delay: 0.03 }, 2.2);
  },

  /** A small, round "oh" for every word she says, on a note that fits the music. */
  'lima-speaks'(begin, { ladder }) {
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
