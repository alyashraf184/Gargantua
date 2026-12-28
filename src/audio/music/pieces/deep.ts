import type { Part, Piece, Section } from '../score';
import { dangerIn } from './danger';

/**
 * TRAPPIST-1 f. A lullaby from the ground of a hidden ocean. It rocks in three
 * like slow waves, and voices sing along from somewhere in the dark.
 */

const DRIFTING = [
  'D2: A3 D4 F4 | D2: A3 C4 F4 | Bb1: F3 Bb3 D4 | Bb1: F3 A3 D4',
  'G2: Bb3 D4 F4 | C2: G3 C4 E4 | F2: A3 C4 F4 | A1: E3 A3 C#4',
  'D2: A3 D4 F4 | C2: G3 C4 E4 | Bb1: F3 Bb3 D4 | F2: A3 C4 F4',
  'G2: Bb3 D4 F4 | Eb2: G3 Bb3 D4 | A1: E3 A3 C#4 | D2: A3 D4 F4',
].join(' | ');
const DRIFTING_TUNE = [
  'A4:2 F5:1 | E5:2 D5:1 | D5:2 F5:1 | C5:2 A4:1',
  'Bb4:2 D5:1 | C5:1 D5:1 E5:1 | F5:2 C5:1 | E5:2 C#5:1',
  'A4:2 F5:1 | G5:2 E5:1 | F5:2 D5:1 | C5:3',
  'D5:1 F5:1 A5:1 | G5:2 D5:1 | E5:2 C#5:1 | D5:3',
].join(' | ');

/** The ice above is a ceiling as high as in a cathedral, and light falls through it. */
const CATHEDRAL = [
  'Bb1: F3 A3 D4 F4 | C2: G3 C4 E4 | F2: A3 C4 F4 | D2: A3 D4 F4',
  'Bb1: F3 A3 D4 F4 | G2: Bb3 D4 F4 | A1: A3 D4 E4 | A1: A3 C#4 E4',
  'Bb1: F3 A3 D4 F4 | C2: G3 C4 E4 | D2: A3 D4 F4 | F2: A3 C4 F4',
  'G2: Bb3 D4 F4 | C2: Bb3 C4 E4 | A1: A3 D4 E4 | A1: A3 C#4 E4',
].join(' | ');
const CATHEDRAL_TUNE = [
  'D5:1 F5:1 A5:1 | G5:2 E5:1 | C6:2 A5:1 | F5:3',
  'D5:1 F5:1 A5:1 | Bb5:2 F5:1 | A5:2 G5:1 | E5:3',
  'D5:1 F5:1 A5:1 | C6:2 G5:1 | A5:2 F5:1 | C6:3',
  'D6:2 Bb5:1 | C6:1 Bb5:1 G5:1 | A5:2 E5:1 | C#5:3',
].join(' | ');
/** The same, for somebody who has to breathe. */
const CATHEDRAL_SUNG = [
  'D5:1 F5:1 A5:1 | G5:2 E5:.5 -:.5 | C6:2 A5:1 | F5:2.5 -:.5',
  'D5:1 F5:1 A5:1 | Bb5:2 F5:.5 -:.5 | A5:2 G5:1 | E5:2.5 -:.5',
  'D5:1 F5:1 A5:1 | C6:2 G5:.5 -:.5 | A5:2 F5:1 | C6:2.5 -:.5',
  'D6:2 Bb5:1 | C6:1 Bb5:1 G5:.5 -:.5 | A5:2 E5:1 | C#5:2.5 -:.5',
].join(' | ');

/** Far below, everything that lives makes its own light. */
const LANTERNS = [
  'Bb1: F3 C4 D4 | Bb1: F3 C4 D4 | F2: A3 C4 E4 | F2: A3 C4 E4',
  'G2: Bb3 D4 F4 | D2: A3 C4 F4 | Eb2: G3 Bb3 D4 | A1: E3 A3 C#4',
].join(' | ');
const LANTERNS_TUNE = [
  'F5:2 D5:1 | C5:2.5 -:.5 | E5:2 C5:1 | A4:2.5 -:.5',
  'D5:2 Bb4:1 | C5:2 A4:1 | Bb4:2 D5:1 | C#5:2.5 -:.5',
].join(' | ');

const SINKING = 'D2: A3 D4 F4 | Bb1: F3 A3 D4 | F2: A3 C4 F4 | D2: A3 D4 F4';
/** The main theme, as if somebody sang it on the other side of the ice. */
const MEMORY = 'A4:2 D5:.5 E5:.5 | F5:2.5 -:.5 | A5:2 F5:.5 E5:.5 | D5:2.5 -:.5';
const SILENCE = '-:3 | -:3 | -:3 | -:3';

const ground: Part = { play: 'bass', on: 'basses', gain: 0.6 };
const glow: Part = { play: 'chords', on: 'halo', voicing: 'high', gain: 0.24 };
/** Up and down again, like a boat at night. */
const waves: Part = {
  play: 'pattern',
  on: 'harp',
  steps: 6,
  order: [0, 1, 2, 3, 2, 1],
  gain: 0.3,
  walks: true,
};
const drops: Part = { play: 'sparkle', on: 'bells', perBar: 0.5, shift: 24, gain: 0.1 };
const voices: Part = { play: 'chords', on: 'choir', gain: [0.16, 0.3], tone: [900, 1800], from: 0.2 };
/** Small lights that answer each other across the dark. */
const lights: Part = {
  play: 'pattern',
  on: 'kalimba',
  steps: 6,
  order: [null, 4, null, 5, 3, null, null, 6, null, 4, 5, null],
  gain: 0.42,
  from: 0.4,
};
const strings: Part = {
  play: 'chords',
  on: 'strings',
  voicing: 'wide',
  gain: [0.16, 0.34],
  tone: [700, 2000],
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
const memory: Part = { play: 'solo', on: 'voice', notes: MEMORY, gain: 0.3, when: 'resting' };
const always: readonly Part[] = [ground, glow, stones, quietSky, ...dangerIn(3)];

const sections: readonly Section[] = [
  { harmony: `${SINKING} | ${SINKING}`, parts: [...always, waves, voices, drops, { ...memory, notes: `${MEMORY} | ${SILENCE}` }] },
  {
    harmony: DRIFTING,
    parts: [
      ...always,
      waves,
      { play: 'solo', on: 'cello', notes: DRIFTING_TUNE, shift: -12, gain: 0.5 },
      voices,
      lights,
      strings,
      drops,
    ],
  },
  {
    harmony: CATHEDRAL,
    parts: [
      ...always,
      { ...waves, order: [0, 2, 4, 5, 4, 2] },
      { play: 'solo', on: 'voice', notes: CATHEDRAL_SUNG, shift: -12, gain: 0.42 },
      { play: 'tune', on: 'strings', notes: CATHEDRAL_TUNE, shift: -12, gain: [0.4, 0.62], tone: 2400, from: 0.6 },
      { ...voices, gain: [0.2, 0.4], tone: [1100, 2600] },
      lights,
      { play: 'tune', on: 'horns', notes: CATHEDRAL_TUNE, shift: -24, gain: [0.3, 0.46], from: 0.8 },
      drops,
    ],
  },
  {
    harmony: DRIFTING,
    slowing: 0.12,
    parts: [
      ...always,
      waves,
      { play: 'solo', on: 'flute', notes: DRIFTING_TUNE, gain: 0.4 },
      { play: 'solo', on: 'cello', notes: DRIFTING_TUNE, shift: -12, gain: 0.3, from: 0.8 },
      { play: 'tune', on: 'strings', notes: DRIFTING_TUNE, shift: 12, gain: 0.4, tone: 4800, from: 1 },
      voices,
      lights,
      strings,
      drops,
    ],
  },
  {
    harmony: LANTERNS,
    parts: [
      { ...ground, gain: [0.42, 0.32] },
      { ...glow, gain: [0.32, 0.22] },
      { play: 'tune', on: 'piano', notes: LANTERNS_TUNE, gain: 0.9 },
      { ...lights, gain: 0.44, from: undefined },
      { ...voices, gain: [0.1, 0.2], tone: 900 },
      { ...drops, perBar: 1.2 },
      stones,
      quietSky,
      ...dangerIn(3),
    ],
  },
  {
    harmony: `${SINKING} | ${SINKING}`,
    parts: [
      { ...ground, gain: [0.32, 0.56] },
      { ...glow, gain: [0.16, 0.26] },
      { ...waves, gain: [0.08, 0.3] },
      voices,
      drops,
      stones,
      quietSky,
      ...dangerIn(3),
      { ...memory, notes: `${SILENCE} | ${MEMORY}` },
    ],
  },
];

export const deep: Piece = {
  beatSeconds: 60 / 82,
  beatsPerBar: 3,
  echoBeats: 1.5,
  sections,
  repeatFrom: 1,
  breath: 0.03,
  answers: true,
};
