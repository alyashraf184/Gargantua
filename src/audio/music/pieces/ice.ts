import type { Part, Piece, Section } from '../score';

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

const STILLNESS = 'D2: A3 C#4 F#4 | D2: G#3 B3 E4 | D2: A3 C#4 F#4 | D2: G#3 B3 E4';

const glow: Part = { play: 'chords', on: 'halo', gain: 0.36 };
const high: Part = { play: 'chords', on: 'halo', shift: 12, gain: 0.16 };
const ground: Part = { play: 'bass', on: 'basses', gain: 0.5 };
const bells = (notes: string): Part => ({ play: 'tune', on: 'bells', notes, gain: 0.95 });
const drops: Part = { play: 'sparkle', on: 'bells', perBar: 1.6, shift: 24, gain: 0.16 };
const strings: Part = {
  play: 'chords',
  on: 'strings',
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
  from: 0.6,
};
const choir: Part = { play: 'chords', on: 'choir', gain: [0.12, 0.34], tone: 2200, from: 0.8 };

const sections: readonly Section[] = [
  { harmony: STILLNESS, parts: [glow, high, ground, drops, strings] },
  { harmony: FROZEN, parts: [glow, high, ground, bells(FROZEN_TUNE), strings, harp] },
  {
    harmony: AURORA,
    parts: [
      { ...glow, gain: 0.4 },
      ground,
      drops,
      { play: 'solo', on: 'voice', notes: AURORA_TUNE, gain: 0.4, from: 0.4 },
      { play: 'tune', on: 'piano', notes: AURORA_TUNE, gain: 0.8 },
      strings,
      harp,
      choir,
    ],
  },
  {
    harmony: FROZEN,
    parts: [
      glow,
      high,
      ground,
      bells(FROZEN_TUNE),
      strings,
      harp,
      choir,
      { play: 'tune', on: 'strings', notes: FROZEN_TUNE, gain: [0.16, 0.34], tone: 3600, from: 1 },
      { play: 'solo', on: 'cello', notes: FROZEN_TUNE, shift: -12, gain: 0.3, from: 1 },
    ],
  },
  { harmony: STILLNESS, parts: [{ ...glow, gain: [0.38, 0.2] }, { ...drops, perBar: 0.9 }] },
];

export const ice: Piece = {
  beatSeconds: 60 / 56,
  beatsPerBar: 3,
  echoBeats: 0.5,
  sections,
  repeatFrom: 0,
};
