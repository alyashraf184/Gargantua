import type { Part, Piece, Section } from '../score';
import { dangerIn } from './danger';

/**
 * HD 189733 b. Music that has no ground to stand on. Its chords jump by big, soft
 * steps from D to B flat to F sharp, and every one of them feels like home until the
 * next one comes. Above them, small glass bells fall. Sideways, of course.
 */

const HOVERING = 'D2: F#3 A3 C#4 E4 | B1: F#3 A3 D4 E4 | G2: B3 D4 F#4 | D2: F#3 A3 D4 E4';
/** The main theme, high up and far away. */
const MEMORY = 'A4:3 D5:.5 E5:.5 | F#5:3 -:1 | A5:3 F#5:.5 E5:.5 | D5:3 -:1';
const SILENCE = '-:4 | -:4 | -:4 | -:4';

const SOARING = [
  'D2: F#3 A3 C#4 E4 | B1: F#3 A3 D4 F#4 | Bb1: F3 A3 D4 F4 | Bb1: F3 A3 D4 F4',
  'F#2: A#3 C#4 F#4 | F#2: A#3 C#4 F#4 | G2: B3 D4 F#4 | A1: E3 A3 D4 E4, A1: E3 A3 C#4 E4',
  'D2: F#3 A3 C#4 E4 | F#2: A3 C#4 F#4 | Bb1: F3 A3 D4 F4 | C2: G3 C4 E4',
  'G2: B3 D4 F#4 | E2: G3 B3 D4 | A1: E3 A3 D4 | A1: E3 A3 C#4',
].join(' | ');
const SOARING_TUNE = [
  'A4:3 C#5:.5 E5:.5 | F#5:4 | F5:3 D5:.5 F5:.5 | A5:3 -:1',
  'A#5:3 G#5:.5 F#5:.5 | C#6:3 -:1 | B5:2 A5:1 F#5:1 | E5:3 -:1',
  'A4:3 C#5:.5 E5:.5 | A5:4 | D6:3 C6:.5 A5:.5 | G5:3 -:1',
  'B5:3 A5:.5 F#5:.5 | G5:2 E5:2 | D5:2 E5:2 | C#5:3 -:1',
].join(' | ');

/** All around the big circle, with everybody who has wings. */
const STORM = [
  'D2: A3 D4 F#4 | D2: A3 D4 F#4 | Bb1: F3 Bb3 D4 F4 | Bb1: F3 Bb3 D4 F4',
  'F#2: A#3 C#4 F#4 | F#2: A#3 C#4 F#4 | G2: B3 D4 G4 | A1: A3 C#4 E4',
  'D2: A3 D4 F#4 | B1: F#3 B3 D4 | G2: B3 D4 G4 | E2: G3 B3 E4',
  'Bb1: F3 Bb3 D4 F4 | C2: G3 C4 E4 | A1: A3 D4 E4 | A1: A3 C#4 E4',
].join(' | ');
const STORM_TUNE = [
  'F#5:3 E5:.5 D5:.5 | A5:3 -:1 | Bb5:3 A5:.5 F5:.5 | D6:3 -:1',
  'C#6:3 A#5:.5 C#6:.5 | A#5:2 F#5:2 | B5:2 D6:2 | C#6:3 A5:.5 -:.5',
  'D6:3 C#6:.5 A5:.5 | F#5:2 B5:2 | B5:3 A5:.5 G5:.5 | G5:2 E5:1.5 -:.5',
  'F5:2 Bb5:2 | G5:2 C6:2 | A5:2 D5:1 E5:1 | E5:3 -:1',
].join(' | ');

/** Far below it glows, and you had better not look for too long. */
const BELOW = [
  'G2: Bb3 D4 F4 | D2: A3 C4 F4 | Eb2: G3 Bb3 D4 | Bb1: F3 A3 D4',
  'G2: Bb3 D4 F4 | C2: G3 Bb3 E4 | A1: E3 A3 D4 | A1: E3 A3 C#4',
].join(' | ');
const BELOW_TUNE = [
  'D5:3 F5:.5 G5:.5 | A5:3 -:1 | G5:3 F5:.5 D5:.5 | F5:3 -:1',
  'D5:3 F5:.5 G5:.5 | E5:2 C5:2 | D5:2 E5:2 | C#5:3 -:1',
].join(' | ');

/** Softer than anywhere else: this is the only world without a ground. */
const abyss: Part = { play: 'bass', on: 'basses', gain: 0.42 };
const glow: Part = { play: 'chords', on: 'halo', voicing: 'high', gain: 0.32 };
/** Three notes on every beat, and the gaps are always somewhere else. */
const rain: Part = {
  play: 'pattern',
  on: 'bells',
  steps: 12,
  order: [5, null, 3, 4, null, null, 2, 4, null, 3, null],
  shift: 12,
  gain: 0.12,
};
const wings: Part = {
  play: 'pattern',
  on: 'harp',
  steps: 12,
  order: [0, 1, 2, 3, 4, 5, 4, 3, 2, 3, 2, 1],
  gain: 0.3,
  walks: true,
};
const choir: Part = { play: 'chords', on: 'choir', gain: [0.12, 0.3], tone: [900, 2400], from: 0.2 };
/** The propellers below the decks, or so it sounds. */
const propellers: Part = {
  play: 'pattern',
  on: 'kalimba',
  steps: 6,
  order: [2, 0, 3, 1, 4, 2],
  gain: 0.36,
  walks: true,
  from: 0.4,
};
const strings: Part = {
  play: 'chords',
  on: 'strings',
  voicing: 'wide',
  gain: [0.16, 0.34],
  tone: [800, 2400],
  from: 0.6,
};
const glitter: Part = { play: 'sparkle', on: 'bells', perBar: 1.2, shift: 24, gain: 0.1 };
const stones: Part = { play: 'pattern', on: 'bowls', steps: 1, order: [1, 3, 0, 2], shift: 12, gain: 0.2, when: 'chorus' };
const quietSky: Part = { play: 'chords', on: 'halo', shift: 12, gain: 0.14, when: 'resting' };
const memory: Part = { play: 'solo', on: 'voice', notes: MEMORY, gain: 0.3, when: 'resting' };
const always: readonly Part[] = [glow, stones, quietSky, ...dangerIn(4)];

const sections: readonly Section[] = [
  {
    harmony: `${HOVERING} | ${HOVERING}`,
    parts: [...always, { ...abyss, gain: [0.2, 0.4] }, wings, rain, choir, { ...memory, notes: `${MEMORY} | ${SILENCE}` }],
  },
  {
    harmony: SOARING,
    parts: [
      ...always,
      abyss,
      wings,
      rain,
      { play: 'solo', on: 'flute', notes: SOARING_TUNE, gain: 0.5 },
      choir,
      propellers,
      strings,
      glitter,
    ],
  },
  {
    harmony: SOARING,
    parts: [
      ...always,
      abyss,
      wings,
      rain,
      { play: 'solo', on: 'voice', notes: SOARING_TUNE, shift: -12, gain: 0.44 },
      { play: 'solo', on: 'cello', notes: SOARING_TUNE, shift: -12, gain: 0.3, from: 0.4 },
      { ...choir, gain: [0.16, 0.34] },
      propellers,
      strings,
      { play: 'surge', beats: 6, gain: 0.3 },
    ],
  },
  {
    harmony: STORM,
    arrives: true,
    parts: [
      ...always,
      { ...abyss, gain: 0.62 },
      wings,
      { ...rain, gain: 0.16 },
      { play: 'drum', beats: [0, 2.67], gain: 0.34 },
      { play: 'tune', on: 'strings', notes: STORM_TUNE, shift: -12, gain: [0.62, 0.8], tone: 3400 },
      { ...choir, gain: [0.26, 0.42], tone: [1200, 2800] },
      propellers,
      { play: 'tune', on: 'horns', notes: STORM_TUNE, shift: -24, gain: [0.42, 0.58], from: 0.8 },
      { play: 'tune', on: 'strings', notes: STORM_TUNE, gain: 0.36, tone: 5000, from: 1 },
      glitter,
    ],
  },
  {
    harmony: BELOW,
    slowing: 0.1,
    parts: [
      ...always,
      { ...abyss, gain: [0.5, 0.36] },
      { ...glow, voicing: 'wide', gain: 0.36, tone: 1600 },
      { play: 'tune', on: 'piano', notes: BELOW_TUNE, gain: 1.05 },
      { ...choir, gain: [0.08, 0.16], tone: 900 },
      glitter,
    ],
  },
  {
    harmony: `${HOVERING} | ${HOVERING}`,
    parts: [
      ...always,
      { ...abyss, gain: [0.24, 0.42] },
      { ...wings, gain: [0.12, 0.3] },
      rain,
      choir,
      strings,
      { ...memory, notes: `${SILENCE} | ${MEMORY}` },
    ],
  },
];

export const blue: Piece = {
  beatSeconds: 60 / 74,
  beatsPerBar: 4,
  // Together with three notes on every beat, the echo fills the gaps in the rain.
  echoBeats: 2 / 3,
  sections,
  repeatFrom: 1,
  breath: 0.03,
  answers: true,
};
