import type { Part, Piece, Section } from '../score';
import { dangerIn } from './danger';

/**
 * LHS 1140 b. A barcarolle, the kind of song that people used to sing while they
 * rowed a boat. It rocks in six like the floes, and somewhere in it are three bells.
 */

const ROCKING = [
  'D2: A3 D4 F#4 | D2: A3 C#4 F#4 | G2: B3 D4 F#4 | G2: B3 D4 E4',
  'B1: F#3 B3 D4 | E2: G3 B3 D4 | A1: E3 A3 D4 | A1: E3 A3 C#4',
  'D2: A3 D4 F#4 | F#2: A3 C#4 F#4 | G2: B3 D4 F#4 | G2: Bb3 D4 E4',
  'D2: A3 D4 F#4 | E2: G3 B3 D4 | A1: G3 C#4 E4 | D2: A3 D4 F#4',
].join(' | ');
const ROCKING_TUNE = [
  'A4:2 D5:1 F#5:3 | E5:2 C#5:1 A4:3 | B4:2 D5:1 F#5:3 | E5:5 -:1',
  'D5:2 F#5:1 B5:3 | A5:2 G5:1 E5:3 | D5:3 E5:2 D5:1 | C#5:5 -:1',
  'A4:2 D5:1 F#5:3 | A5:2 F#5:1 C#5:3 | D5:2 F#5:1 B5:3 | Bb5:3 G5:2 E5:1',
  'A5:4 F#5:2 | G5:2 E5:1 D5:3 | E5:3 C#5:3 | D5:5 -:1',
].join(' | ');

/** The whole round ocean, seen from above. The harmony turns once around, too. */
const ROUND = [
  'Bb1: F3 A3 D4 F4 | Bb1: F3 A3 D4 F4 | C2: G3 C4 E4 | C2: G3 C4 E4',
  'D2: A3 D4 F#4 | D2: A3 D4 F#4 | B1: F#3 B3 D4 | B1: F#3 B3 D4',
  'G2: B3 D4 F#4 | A1: E3 A3 C#4 | F#2: A3 C#4 F#4 | B1: F#3 B3 D4',
  'G2: B3 D4 G4 | E2: G3 B3 D4 | A1: A3 D4 E4 | A1: A3 C#4 E4',
].join(' | ');
const ROUND_TUNE = [
  'D5:3 F5:3 | A5:4 F5:2 | G5:3 E5:3 | C5:5 -:1',
  'F#5:3 A5:3 | D6:4 A5:2 | B5:3 F#5:3 | D5:5 -:1',
  'B5:3 D6:3 | C#6:4 A5:2 | A5:3 C#6:2 A5:1 | B5:5 -:1',
  'G5:3 B5:3 | E5:3 G5:2 F#5:1 | A5:3 E5:3 | C#5:5 -:1',
].join(' | ');

/** The song of the three bells. */
const BELLS = [
  'G2: B3 D4 F#4 | D2: A3 D4 F#4 | G2: B3 D4 F#4 | D2: A3 C#4 F#4',
  'E2: G3 B3 D4 | B1: F#3 B3 D4 | G2: Bb3 D4 E4 | A1: E3 A3 C#4',
].join(' | ');
const BELLS_TUNE = [
  'F#5:3 D5:3 | A4:5 -:1 | F#5:2 E5:1 D5:3 | C#5:5 -:1',
  'B4:3 D5:3 | F#5:5 -:1 | E5:3 D5:2 Bb4:1 | A4:5 -:1',
].join(' | ');

const SHORE = 'D2: A3 D4 F#4 | G2: B3 D4 F#4 | D2: A3 C#4 F#4 | G2: B3 D4 E4';
/** The main theme, from far across the water. */
const MEMORY = 'A4:4 D5:1 E5:1 | F#5:5 -:1 | A5:4 F#5:1 E5:1 | D5:5 -:1';
const SILENCE = '-:6 | -:6 | -:6 | -:6';

const ground: Part = { play: 'bass', on: 'basses', gain: 0.56 };
const glow: Part = { play: 'chords', on: 'halo', voicing: 'high', gain: 0.28 };
/** The boat rocks: up on one side, and down on the other. */
const rowing: Part = {
  play: 'pattern',
  on: 'harp',
  steps: 6,
  order: [0, 2, 3, 4, 3, 2],
  gain: 0.44,
  walks: true,
};
/** Sunlight on small waves. */
const glitter: Part = { play: 'sparkle', on: 'bells', perBar: 0.9, shift: 24, gain: 0.17 };
const voices: Part = { play: 'chords', on: 'choir', gain: [0.2, 0.36], tone: [1000, 2300], from: 0.2 };
/** Floes that touch each other for a moment, and part again. */
const floating: Part = {
  play: 'pattern',
  on: 'kalimba',
  steps: 6,
  order: [null, null, 4, null, 3, 5, null, 4, null, null, 6, 5],
  gain: 0.5,
  from: 0.4,
};
const strings: Part = {
  play: 'chords',
  on: 'strings',
  voicing: 'wide',
  gain: [0.16, 0.34],
  tone: [800, 2300],
  from: 0.6,
};
const stones: Part = {
  play: 'pattern',
  on: 'bowls',
  steps: 1,
  order: [1, 3, 2, 4],
  shift: 12,
  gain: 0.2,
  when: 'chorus',
};
const quietSky: Part = { play: 'chords', on: 'halo', shift: 12, gain: 0.14, when: 'resting' };
const memory: Part = { play: 'solo', on: 'voice', notes: MEMORY, gain: 0.34, when: 'resting' };
const always: readonly Part[] = [ground, glow, stones, quietSky, ...dangerIn(6)];

const sections: readonly Section[] = [
  {
    harmony: `${SHORE} | ${SHORE}`,
    parts: [...always, rowing, voices, glitter, { ...memory, notes: `${MEMORY} | ${SILENCE}` }],
  },
  {
    harmony: ROCKING,
    parts: [
      ...always,
      rowing,
      { play: 'solo', on: 'flute', notes: ROCKING_TUNE, gain: 0.5 },
      voices,
      floating,
      strings,
      glitter,
    ],
  },
  {
    harmony: ROUND,
    parts: [
      ...always,
      { ...rowing, order: [0, 2, 4, 5, 4, 2] },
      { play: 'solo', on: 'voice', notes: ROUND_TUNE, shift: -12, gain: 0.42 },
      { ...voices, gain: [0.2, 0.42], tone: [1100, 2800] },
      floating,
      { play: 'tune', on: 'strings', notes: ROUND_TUNE, shift: -12, gain: [0.4, 0.62], tone: 2600, from: 0.6 },
      { play: 'tune', on: 'horns', notes: ROUND_TUNE, shift: -24, gain: [0.3, 0.46], from: 0.8 },
      glitter,
    ],
  },
  {
    harmony: ROCKING,
    slowing: 0.1,
    parts: [
      ...always,
      rowing,
      { play: 'solo', on: 'cello', notes: ROCKING_TUNE, shift: -12, gain: 0.52 },
      { play: 'solo', on: 'flute', notes: ROCKING_TUNE, gain: 0.26, from: 0.8 },
      { play: 'tune', on: 'strings', notes: ROCKING_TUNE, shift: 12, gain: 0.38, tone: 5000, from: 1 },
      voices,
      floating,
      strings,
      glitter,
    ],
  },
  {
    harmony: BELLS,
    parts: [
      { ...ground, gain: [0.42, 0.32] },
      { ...glow, gain: [0.32, 0.22] },
      { play: 'tune', on: 'piano', notes: BELLS_TUNE, gain: 0.8 },
      { play: 'tune', on: 'bells', notes: BELLS_TUNE, shift: 12, gain: 0.26 },
      { ...voices, gain: [0.1, 0.2], tone: 900 },
      { ...glitter, perBar: 1.6 },
      stones,
      quietSky,
      ...dangerIn(6),
    ],
  },
  {
    harmony: `${SHORE} | ${SHORE}`,
    parts: [
      { ...ground, gain: [0.32, 0.54] },
      { ...glow, gain: [0.16, 0.26] },
      { ...rowing, gain: [0.1, 0.44] },
      voices,
      glitter,
      stones,
      quietSky,
      ...dangerIn(6),
      { ...memory, notes: `${SILENCE} | ${MEMORY}` },
    ],
  },
];

export const floes: Piece = {
  beatSeconds: 60 / 160,
  beatsPerBar: 6,
  echoBeats: 3,
  sections,
  repeatFrom: 1,
  breath: 0.035,
  answers: true,
};
