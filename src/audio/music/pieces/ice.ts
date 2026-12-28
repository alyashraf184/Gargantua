import type { Part, Piece, Section } from '../score';
import { dangerIn } from './danger';

/**
 * TRAPPIST-1 h. Almost nothing moves here. Glass bells, a glow that shifts like
 * light in ice, and so much room between the notes that you can hear the cold.
 */

const FROZEN = [
  'D2: A3 C#4 F#4 | D2: G#3 B3 E4 | B1: A3 D4 F#4 | F#2: A3 C#4 G#4',
  'G2: B3 D4 F#4 | F#2: A3 D4 F#4 | E2: G3 D4 F#4 | A1: A3 D4 E4, A1: A3 C#4 E4',
].join(' | ');
const FROZEN_TUNE = [
  'F#5:2 A5:1 | B5:3 | C#6:2 A5:1 | G#5:3',
  'A5:2 G5:.5 F#5:.5 | F#5:1 E5:1 D5:1 | B4:1 E5:1 F#5:1 | E5:3',
].join(' | ');

/** The bass stays on one note, like the ground. Above it the light changes. */
const AURORA = [
  'D2: F#3 A3 C#4 F#4 | D2: F3 A3 D4 F4 | D2: F#3 A3 C#4 E4 | D2: G3 Bb3 D4 E4',
  'D2: F#3 A3 D4 F#4 | D2: E3 G3 C4 E4 | B1: F#3 A3 D4 F#4 | A1: E3 A3 D4 E4, A1: E3 A3 C#4 E4',
].join(' | ');
const AURORA_TUNE = [
  'A5:3 | A5:2 F5:1 | E5:2 F#5:1 | D5:2 E5:1',
  'F#5:3 | G5:1 E5:2 | D5:2 F#5:1 | E5:3',
].join(' | ');

/** Deep under the ice it is dark, and then for a moment something warm shines. */
const DEPTH = [
  'Bb1: F3 A3 D4 F4 | Bb1: F3 A3 C4 E4 | G2: Bb3 D4 F4 A4 | D2: A3 D4 F4 A4',
  'Bb1: F3 A3 D4 F4 | C2: G3 C4 E4 G4 | D2: F#3 A3 D4 E4 | A1: E3 A3 D4 E4, A1: E3 A3 C#4 E4',
].join(' | ');
const DEPTH_TUNE = [
  'D5:2 F5:1 | E5:2.5 -:.5 | D5:1.5 F5:.5 A5:1 | A5:2 -:1',
  'D6:2 C6:1 | G5:2 E5:1 | F#5:2.5 -:.5 | E5:1.5 D5:.5 C#5:1',
].join(' | ');

const STILLNESS = 'D2: A3 C#4 F#4 | D2: G#3 B3 E4 | D2: A3 C#4 F#4 | D2: G#3 B3 E4';

const glow: Part = { play: 'chords', on: 'halo', gain: 0.36 };
const high: Part = { play: 'chords', on: 'halo', shift: 12, gain: 0.16 };
const ground: Part = { play: 'bass', on: 'basses', gain: 0.5 };
const bells = (notes: string, shift = 0): Part => ({ play: 'tune', on: 'bells', notes, shift, gain: 0.95 });
const drops: Part = { play: 'sparkle', on: 'bells', perBar: 1.6, shift: 24, gain: 0.16 };
const strings: Part = {
  play: 'chords',
  on: 'strings',
  voicing: 'wide',
  shift: 12,
  gain: [0.08, 0.2],
  tone: [1800, 3800],
  from: 0.2,
};
const harp: Part = {
  play: 'pattern',
  on: 'harp',
  steps: 6,
  order: [0, 1, 2, 3, 4, 5, 4, 3, 2],
  shift: 12,
  gain: 0.2,
  walks: true,
  from: 0.6,
};
const choir: Part = { play: 'chords', on: 'choir', gain: [0.08, 0.22], tone: 2200, from: 0.8 };
const stones: Part = {
  play: 'pattern',
  on: 'bowls',
  steps: 1,
  order: [1, 3, 2, 4, 3],
  shift: 12,
  gain: 0.22,
  when: 'chorus',
};
/** Far away and long ago, somebody played the main theme on a piano. */
const memory: Part = {
  play: 'tune',
  on: 'piano',
  notes: '-:3 | -:3 | A4:2 D5:.5 E5:.5 | C#5:3',
  gain: 0.8,
  when: 'resting',
};
const quietSky: Part = { play: 'chords', on: 'choir', shift: 12, gain: 0.08, tone: 1500, when: 'resting' };
const danger = dangerIn(3);

/** So little that you can hear the ice itself. */
const silence: Section = {
  harmony: `${STILLNESS} | ${STILLNESS}`,
  parts: [
    { ...glow, gain: [0.36, 0.12] },
    { ...drops, perBar: 0.7 },
    stones,
    quietSky,
    ...danger,
    { ...memory, notes: `${'-:3 | '.repeat(4)}-:3 | -:3 | A4:2 D5:.5 E5:.5 | C#5:3` },
  ],
};

const sections: readonly Section[] = [
  { harmony: STILLNESS, parts: [glow, high, ground, drops, strings, stones, quietSky, ...danger, memory] },
  {
    harmony: FROZEN,
    parts: [glow, high, ground, bells(FROZEN_TUNE), strings, harp, stones, quietSky, ...danger],
  },
  {
    harmony: AURORA,
    parts: [
      { ...glow, gain: 0.4 },
      ground,
      drops,
      { play: 'solo', on: 'voice', notes: AURORA_TUNE, gain: 0.32, from: 0.4 },
      { play: 'tune', on: 'piano', notes: AURORA_TUNE, gain: 0.56 },
      strings,
      harp,
      choir,
      stones,
      quietSky,
      ...danger,
    ],
  },
  {
    harmony: FROZEN,
    slowing: 0.16,
    parts: [
      glow,
      high,
      ground,
      bells(FROZEN_TUNE),
      strings,
      harp,
      choir,
      { play: 'tune', on: 'strings', notes: FROZEN_TUNE, gain: [0.12, 0.26], tone: 3600, from: 1 },
      { play: 'solo', on: 'cello', notes: FROZEN_TUNE, shift: -12, gain: 0.26, from: 1 },
      stones,
      quietSky,
      ...danger,
    ],
  },
  silence,
  {
    harmony: DEPTH,
    parts: [
      { ...glow, gain: [0.3, 0.42] },
      { ...ground, gain: 0.6 },
      { play: 'solo', on: 'flute', notes: DEPTH_TUNE, gain: 0.42 },
      { ...strings, shift: 0, gain: [0.1, 0.26], tone: [900, 2400] },
      { play: 'chords', on: 'horns', gain: [0.05, 0.2], from: 0.6 },
      choir,
      { ...drops, perBar: 0.8 },
      stones,
      quietSky,
      ...danger,
    ],
  },
  {
    harmony: AURORA,
    slowing: 0.2,
    parts: [
      glow,
      high,
      ground,
      { ...bells(AURORA_TUNE, 12), gain: 0.5 },
      { play: 'solo', on: 'voice', notes: AURORA_TUNE, shift: -12, gain: 0.3, from: 0.4 },
      strings,
      harp,
      choir,
      stones,
      quietSky,
      ...danger,
    ],
  },
  silence,
];

export const ice: Piece = {
  beatSeconds: 60 / 56,
  beatsPerBar: 3,
  echoBeats: 0.5,
  sections,
  repeatFrom: 1,
  breath: 0.035,
  answers: true,
};
