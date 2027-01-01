import type { Part, Piece, Section } from '../score';
import { ABOVE, ANSWER, ANSWER_TUNE, BREATHING } from './theme';

/**
 * The song of Lima, as she played it every evening. Its nine notes are the nine lights
 * (data/song.ts): three short calls, and every one of them ends with a long note.
 *
 * At her camps, it asks a question, and then it waits. There are four bars where somebody
 * else should play, and nobody does. She tries the first two notes again, and waits again.
 *
 * In her ship, you sit down next to her, and for the first time somebody answers: with the
 * main theme of the whole game. It was always the other half of her song.
 */

/** Warm, and a bit unsure at the end, like somebody who looks at the door. */
const EVENING = [
  'D2: F#3 A3 D4 E4 | G2: D3 G3 B3 D4 | A1: E3 G3 A3 D4 | D2: F#3 A3 D4 E4',
  'B1: F#3 A3 B3 D4 | G2: F#3 A3 B3 D4 | E2: G3 B3 D4 | A1: G3 A3 D4 E4, A1: G3 A3 C#4 E4',
].join(' | ');
/** The second half borrows its last chords from the theme. So the answer fits as soon as it comes. */
const NIGHT = [
  'E2: G3 B3 D4 F#4 | F#2: A3 C#4 E4 | G2: B3 D4 F#4 | A1: G3 A3 D4 E4',
  'Bb1: F3 A3 D4 F4 | C2: G3 C4 D4 E4 | D2: F#3 A3 D4 E4 | D2: F#3 A3 D4 F#4',
].join(' | ');

/** The nine notes. */
const CALL = 'A4:1 D5:1 E5:2 | G5:1 E5:1 D5:2 | A5:1 G5:1 D5:2 | -:4';
const CALL_HIGHER = 'B4:1 E5:1 F#5:2 | A5:1 F#5:1 E5:2 | B5:1 A5:1 E5:2 | -:4';
/** Nobody is there. She tries the beginning once more, and then she only listens. */
const WAITING = '-:4 | -:4 | A4:1 D5:1 -:2 | -:4';
const STILL_WAITING = '-:4 | -:4 | -:4 | -:4';

/** Somebody is there. Long, short, short, long: this is how you have sounded all along. */
const REPLY = 'F#5:3 E5:.5 D5:.5 | B4:4 | G5:3 F#5:.5 E5:.5 | D5:2 C#5:2';
const REPLY_HOME = 'A5:3 G5:.5 F5:.5 | E5:1 D5:.5 E5:.5 G5:2 | F#5:4 | -:4';
/** The same for somebody who has to breathe. */
const REPLY_SUNG = 'F#5:3 E5:.5 D5:.5 | B4:3 -:1 | G5:3 F#5:.5 E5:.5 | D5:2 C#5:1.5 -:.5';
const REPLY_HOME_SUNG = 'A5:3 G5:.5 F5:.5 | E5:1 D5:.5 E5:.5 G5:1.5 -:.5 | F#5:4 | -:4';
/** Later, you play along while she plays: six steps below her, like two people on one bench. */
const BESIDE_HER = 'F#4:1 A4:1 C#5:2 | B4:1 G4:1 B4:2 | E5:1 D5:1 G4:2 | F#4:4';
const BESIDE_HER_HIGHER = 'G4:1 G4:1 A4:2 | C#5:1 A4:1 C#5:2 | D5:1 C#5:1 B4:2 | A4:4';
/** Her nine notes again, high above the great theme, where they have a place for the first time. */
const HER_LIGHTS = [
  'A4:1 D5:1 E5:2 | E5:1 C#5:1 A4:2 | F#5:1 D5:1 B4:2 | A4:1 B4:1 D5:2',
  'A4:1 D5:1 F5:2 | G4:1 C5:1 E5:2 | A4:1 D5:1 E5:2 | F#5:4',
].join(' | ');

const silent = (first: string): string => `${first} | ${STILL_WAITING}`;

const ground: Part = { play: 'bass', on: 'basses', gain: 0.5 };
const glow: Part = { play: 'chords', on: 'halo', voicing: 'high', gain: 0.24 };
const stars: Part = { play: 'sparkle', on: 'bells', perBar: 0.5, shift: 24, gain: 0.09 };
/** Like somebody who taps on the rim of a cup. */
const tapping: Part = { play: 'pattern', on: 'harp', steps: 8, order: [0, null, 2, null, 3, null, 2, null], gain: 0.26 };
/** When she is alone, all of them play so softly that you can hear how empty the other four bars are. */
const softly: readonly Part[] = [{ ...ground, gain: 0.34 }, { ...glow, gain: 0.17 }, { ...tapping, gain: 0.15 }];

/** Every planet has its own player for her song, and some of them like it a bit lower. */
type Lead = (notes: string) => Part;

const alone = (lead: Lead): readonly Section[] => {
  const evening = (harmony: string, notes: string, warmth: readonly [number, number]): Section => ({
    harmony,
    parts: [
      ...softly,
      lead(notes),
      { play: 'chords', on: 'strings', voicing: 'wide', gain: warmth, tone: [700, 1300] },
      stars,
    ],
  });
  return [
    evening(EVENING, `${CALL} | ${WAITING}`, [0.1, 0.05]),
    evening(NIGHT, silent(CALL_HIGHER), [0.12, 0.08]),
    // For a while, there is only the kettle.
    { harmony: BREATHING, parts: [{ ...ground, gain: 0.3 }, { ...glow, gain: [0.2, 0.12] }, { ...stars, perBar: 1 }] },
  ];
};

const pieceOf = (sections: readonly Section[], repeatFrom = 0): Piece => ({
  beatSeconds: 60 / 84,
  beatsPerBar: 4,
  echoBeats: 1.5,
  sections,
  repeatFrom,
  breath: 0.03,
});

const LEADS = {
  twilight: (notes) => ({ play: 'tune', on: 'kalimba', notes, gain: 0.95 }),
  ice: (notes) => ({ play: 'tune', on: 'bells', notes, shift: 12, gain: 0.62 }),
  storm: (notes) => ({ play: 'solo', on: 'flute', notes, gain: 0.5 }),
  deep: (notes) => ({ play: 'tune', on: 'bowls', notes, gain: 0.72 }),
  bare: (notes) => ({ play: 'tune', on: 'piano', notes, gain: 1 }),
  lava: (notes) => ({ play: 'solo', on: 'cello', notes, shift: -12, gain: 0.46 }),
  floes: (notes) => ({ play: 'tune', on: 'harp', notes, gain: 0.95 }),
  ash: (notes) => ({ play: 'tune', on: 'kalimba', notes, shift: -12, gain: 1 }),
  blue: (notes) => ({ play: 'solo', on: 'voice', notes, gain: 0.34 }),
} as const satisfies Record<string, Lead>;

export type TeaPlace = keyof typeof LEADS;

/** One for every kind of planet. */
export const TEA_MUSIC = Object.fromEntries(
  Object.entries(LEADS).map(([place, lead]) => [place, pieceOf(alone(lead))]),
) as Readonly<Record<TeaPlace, Piece>>;

/** In this piece, the piano is Lima, and the cello is you. */
const hers = (notes: string, gain = 1): Part => ({ play: 'tune', on: 'piano', notes, gain });
const yours = (notes: string, gain = 0.5): Part => ({ play: 'solo', on: 'cello', notes, shift: -12, gain });
const warm = (gain: readonly [number, number], tone: readonly [number, number]): Part => ({
  play: 'chords',
  on: 'strings',
  voicing: 'wide',
  gain,
  tone,
});
/** Up the strings and down again. */
const WAVE = [0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1, 2, 3, 2, 1];

const meeting: readonly Section[] = [
  // She asks, as she has done every evening. This time, there is an answer.
  {
    harmony: EVENING,
    parts: [ground, glow, tapping, hers(`${CALL} | ${STILL_WAITING}`), yours(`${STILL_WAITING} | ${REPLY_SUNG}`), warm([0.08, 0.3], [800, 1700]), stars],
  },
  {
    harmony: NIGHT,
    parts: [
      ground,
      glow,
      tapping,
      hers(`${CALL_HIGHER} | ${STILL_WAITING}`),
      { play: 'solo', on: 'flute', notes: `${STILL_WAITING} | ${REPLY_HOME_SUNG}`, gain: 0.46 },
      yours(`${STILL_WAITING} | ${REPLY_HOME_SUNG}`, 0.4),
      warm([0.26, 0.42], [1400, 2400]),
      { play: 'chords', on: 'choir', gain: [0.04, 0.22], tone: 2200 },
      stars,
    ],
  },
  // And now both of you play at the same time.
  {
    harmony: EVENING,
    parts: [
      { ...ground, gain: 0.58 },
      glow,
      { play: 'pattern', on: 'harp', steps: 16, order: WAVE, gain: [0.16, 0.24] },
      hers(`${CALL} | ${REPLY}`),
      { play: 'tune', on: 'kalimba', notes: silent(CALL), shift: 12, gain: 0.34 },
      yours(`${BESIDE_HER} | ${REPLY_SUNG}`, 0.52),
      { play: 'tune', on: 'strings', notes: `${STILL_WAITING} | ${REPLY}`, gain: [0.3, 0.46], tone: 3000 },
      warm([0.3, 0.4], [1500, 2400]),
      { play: 'chords', on: 'choir', gain: [0.14, 0.26], tone: 2600 },
      stars,
    ],
  },
  {
    harmony: NIGHT,
    slowing: 0.1,
    parts: [
      { ...ground, gain: 0.64 },
      glow,
      { play: 'pattern', on: 'harp', steps: 16, order: WAVE, gain: [0.2, 0.3] },
      hers(`${CALL_HIGHER} | ${REPLY_HOME}`),
      { play: 'tune', on: 'kalimba', notes: silent(CALL_HIGHER), shift: 12, gain: 0.34 },
      yours(`${BESIDE_HER_HIGHER} | ${REPLY_HOME_SUNG}`, 0.52),
      { play: 'tune', on: 'strings', notes: `${STILL_WAITING} | ${REPLY_HOME}`, gain: [0.4, 0.62], tone: 3600 },
      { play: 'tune', on: 'horns', notes: `${STILL_WAITING} | ${REPLY_HOME}`, shift: -12, gain: [0.2, 0.46] },
      warm([0.36, 0.5], [1900, 3000]),
      { play: 'chords', on: 'choir', gain: [0.2, 0.42], tone: 3200 },
      { play: 'surge', beats: 8, gain: 0.05 },
      { ...stars, perBar: 1.5 },
    ],
  },
  // The theme and the song of the nine lights, for the first time together.
  {
    harmony: ANSWER,
    arrives: true,
    parts: [
      { ...ground, gain: 0.76 },
      { play: 'pattern', on: 'harp', steps: 16, order: WAVE, gain: 0.28 },
      { play: 'tune', on: 'strings', notes: ANSWER_TUNE, gain: 0.5, tone: 4600 },
      { play: 'tune', on: 'strings', notes: ANSWER_TUNE, shift: -12, gain: 0.4, tone: 2600 },
      { play: 'tune', on: 'horns', notes: ANSWER_TUNE, shift: -12, gain: 0.44 },
      { play: 'tune', on: 'bells', notes: HER_LIGHTS, shift: 12, gain: 0.5 },
      { play: 'tune', on: 'piano', notes: HER_LIGHTS, shift: 12, gain: 0.62 },
      { play: 'solo', on: 'voice', notes: ABOVE, gain: 0.34 },
      { play: 'chords', on: 'choir', gain: 0.44, tone: 3800 },
      { play: 'chords', on: 'strings', gain: 0.38, tone: 2500 },
      { play: 'drum', beats: [0], gain: 0.3 },
      { ...stars, perBar: 3, gain: 0.13 },
    ],
  },
  // Two cups, and nothing left to say. This part may go on for as long as you like.
  {
    harmony: `${BREATHING} | ${BREATHING}`,
    parts: [
      ground,
      glow,
      tapping,
      hers('A4:1 D5:1 E5:2 | -:4 | -:4 | -:4', 0.8),
      yours('-:4 | A4:3 D5:.5 E5:.5 | F#5:3 -:1 | -:4', 0.36),
      warm([0.28, 0.12], [1800, 900]),
      { play: 'chords', on: 'choir', gain: [0.24, 0.06], tone: [2400, 1000] },
      stars,
    ],
  },
  {
    harmony: EVENING,
    parts: [ground, glow, tapping, hers(`${CALL} | ${STILL_WAITING}`, 0.85), yours(`${BESIDE_HER} | ${REPLY_SUNG}`, 0.38), warm([0.12, 0.26], [800, 1500]), stars],
  },
  {
    harmony: NIGHT,
    parts: [ground, glow, tapping, hers(`${CALL_HIGHER} | ${STILL_WAITING}`, 0.85), yours(`${BESIDE_HER_HIGHER} | ${REPLY_HOME_SUNG}`, 0.38), warm([0.2, 0.3], [900, 1700]), stars],
  },
];

/** Tea for two. */
export const together: Piece = pieceOf(meeting, 5);
