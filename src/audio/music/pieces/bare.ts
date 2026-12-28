import type { Part, Piece, Section } from '../score';
import { dangerIn } from './danger';

/**
 * TRAPPIST-1 b. Music for a desert below a black sky: dry, plucked notes that
 * hurry along like boots on hot stone, and a lonely tune that takes its time. In
 * the shade, everything stops for a moment and breathes.
 */

const NOON = [
  'D2: A3 D4 F4 | D2: A3 C4 F4 | Bb1: F3 Bb3 D4 | C2: G3 C4 E4',
  'D2: A3 D4 F4 | F2: A3 C4 F4 | G2: Bb3 D4 G4 | A1: A3 C#4 E4',
  'D2: A3 D4 F4 | C2: G3 C4 E4 | Bb1: F3 Bb3 D4 | F2: A3 C4 F4',
  'Eb2: G3 Bb3 D4 | Bb1: F3 Bb3 D4 | A1: E3 A3 C#4 | D2: A3 D4 F4',
].join(' | ');
/** Three times it climbs from the same note, and every time it sees a bit farther. */
const NOON_TUNE = [
  'A4:1.5 D5:.5 E5:1 F5:1 | E5:3 C5:1 | D5:1.5 F5:.5 D5:1 Bb4:1 | C5:3.5 -:.5',
  'A4:1.5 D5:.5 E5:1 F5:1 | A5:3 G5:1 | F5:1 D5:1 Bb4:1 D5:1 | E5:2.5 C#5:1 -:.5',
  'F5:1.5 E5:.5 D5:1 A4:1 | G5:2 E5:1 C5:1 | F5:1.5 D5:.5 Bb4:1 D5:1 | C5:3 A4:.5 -:.5',
  'Bb4:1 D5:1 G5:1 F5:1 | F5:2 D5:2 | E5:2 C#5:1.5 -:.5 | D5:3.5 -:.5',
].join(' | ');

/** The star, right above you. It fills half of the sky. */
const BLAZE = [
  'Bb1: F3 Bb3 D4 F4 | F2: A3 C4 F4 | C2: G3 C4 E4 | D2: A3 D4 F4',
  'Bb1: F3 Bb3 D4 F4 | G2: Bb3 D4 G4 | A1: A3 D4 E4 | A1: A3 C#4 E4',
  'Bb1: F3 Bb3 D4 F4 | C2: G3 C4 E4 | D2: A3 D4 F4 | F2: A3 C4 F4',
  'G2: Bb3 D4 F4 | Eb2: G3 Bb3 Eb4 | A1: A3 D4 E4 | A1: A3 C#4 E4',
].join(' | ');
const BLAZE_TUNE = [
  'D5:1 F5:1 Bb5:2 | A5:3 F5:1 | G5:1 E5:1 C5:1 E5:1 | F5:3 E5:1',
  'D5:1 F5:1 Bb5:1 C6:1 | D6:2 Bb5:2 | A5:3 G5:1 | E5:4',
  'D5:1 F5:1 Bb5:2 | C6:3 G5:1 | A5:1 F5:1 D5:1 F5:1 | C6:4',
  'D6:1.5 C6:.5 Bb5:1 G5:1 | G5:2 Bb5:2 | A5:2 D5:1 E5:1 | C#5:4',
].join(' | ');

/** Cool air at last. Well, a little cooler. */
const SHADE = [
  'F2: A3 C4 E4 | F2: A3 C4 E4 | Bb1: F3 A3 D4 | Bb1: F3 A3 D4',
  'G2: Bb3 D4 F4 | D2: A3 C4 F4 | Eb2: G3 Bb3 D4 | A1: E3 A3 C#4',
].join(' | ');
const SHADE_TUNE = [
  'C5:1.5 E5:.5 A5:2 | G5:1 E5:1 C5:1 -:1 | D5:1.5 F5:.5 A5:2 | F5:2.5 -:1.5',
  'D5:1.5 F5:.5 Bb5:2 | A5:2 F5:1 -:1 | G5:1 D5:1 Bb4:2 | C#5:3 -:1',
].join(' | ');

const EMPTY = 'D2: A3 D4 F4 | D2: A3 C4 F4 | Bb1: F3 A3 D4 | A1: E3 A3 D4';
/** The main theme, very far away. */
const MEMORY = 'A4:3 D5:.5 E5:.5 | F5:3 -:1 | A5:3 F5:.5 E5:.5 | D5:3 -:1';
const SILENCE = '-:4 | -:4 | -:4 | -:4';

const ground: Part = { play: 'bass', on: 'basses', gain: 0.6 };
const glow: Part = { play: 'chords', on: 'halo', voicing: 'wide', gain: 0.2, tone: 1700 };
/** Quick feet on hot stone. */
const feet: Part = {
  play: 'pattern',
  on: 'harp',
  steps: 8,
  order: [0, 2, 1, 2, null, 2, 1, 3],
  gain: 0.34,
  walks: true,
};
/** Stones that crack in the heat. */
const cracks: Part = {
  play: 'pattern',
  on: 'kalimba',
  steps: 8,
  order: [null, null, 3, null, null, 4, null, 2],
  gain: 0.4,
  from: 0.2,
};
const steps: Part = { play: 'drum', beats: [0, 2.5], gain: 0.3, from: 0.4 };
const strings: Part = {
  play: 'chords',
  on: 'strings',
  voicing: 'wide',
  gain: [0.14, 0.32],
  tone: [800, 2300],
  from: 0.6,
};
const stars: Part = { play: 'sparkle', on: 'bells', perBar: 0.7, shift: 24, gain: 0.16 };
const stones: Part = { play: 'pattern', on: 'bowls', steps: 1, order: [0, 2, 1, 3], shift: 12, gain: 0.2, when: 'chorus' };
const quietSky: Part = { play: 'chords', on: 'halo', shift: 12, gain: 0.14, when: 'resting' };
const memory: Part = { play: 'solo', on: 'flute', notes: MEMORY, gain: 0.3, when: 'resting' };
const always: readonly Part[] = [ground, glow, stones, quietSky, ...dangerIn(4)];

const sections: readonly Section[] = [
  { harmony: `${EMPTY} | ${EMPTY}`, parts: [...always, feet, cracks, stars, { ...memory, notes: `${MEMORY} | ${SILENCE}` }] },
  {
    harmony: NOON,
    parts: [
      ...always,
      feet,
      { play: 'solo', on: 'flute', notes: NOON_TUNE, gain: 0.44 },
      cracks,
      steps,
      strings,
      stars,
    ],
  },
  {
    harmony: BLAZE,
    parts: [
      ...always,
      { ...feet, order: [0, 2, 3, 2, 1, 2, 3, 4] },
      { play: 'tune', on: 'strings', notes: BLAZE_TUNE, shift: -12, gain: [0.76, 0.96], tone: 3000 },
      { play: 'chords', on: 'choir', gain: [0.2, 0.42], tone: [1000, 2400], from: 0.6 },
      cracks,
      { ...steps, beats: [0, 1.5, 2.5], gain: 0.36 },
      { play: 'tune', on: 'horns', notes: BLAZE_TUNE, shift: -24, gain: [0.44, 0.62], from: 0.8 },
      stars,
    ],
  },
  {
    harmony: NOON,
    slowing: 0.1,
    parts: [
      ...always,
      feet,
      { play: 'solo', on: 'cello', notes: NOON_TUNE, shift: -12, gain: 0.52 },
      { play: 'solo', on: 'flute', notes: NOON_TUNE, gain: 0.3, from: 0.8 },
      { play: 'tune', on: 'strings', notes: NOON_TUNE, shift: 12, gain: 0.38, tone: 4800, from: 1 },
      cracks,
      steps,
      strings,
      stars,
    ],
  },
  {
    harmony: SHADE,
    parts: [
      { ...ground, gain: [0.46, 0.38] },
      { ...glow, voicing: 'high', gain: [0.4, 0.28] },
      { play: 'tune', on: 'piano', notes: SHADE_TUNE, gain: 1.2 },
      { play: 'chords', on: 'choir', gain: [0.08, 0.18], tone: 900, from: 0.2 },
      { ...stars, perBar: 1.3 },
      stones,
      quietSky,
      ...dangerIn(4),
    ],
  },
  {
    harmony: `${EMPTY} | ${EMPTY}`,
    parts: [
      { ...ground, gain: [0.32, 0.56] },
      glow,
      { ...feet, gain: [0.1, 0.34] },
      cracks,
      stars,
      stones,
      quietSky,
      ...dangerIn(4),
      { ...memory, notes: `${SILENCE} | ${MEMORY}` },
    ],
  },
];

export const bare: Piece = {
  beatSeconds: 60 / 92,
  beatsPerBar: 4,
  echoBeats: 0.75,
  sections,
  repeatFrom: 1,
  breath: 0.02,
  answers: true,
};
