import type { Part, Piece, Section } from '../score';
import { dangerIn } from './danger';

/**
 * 55 Cancri e. Everything is heavy here, so the music is as well: a slow deep
 * heartbeat, a cello that has to pull every note upward, and embers in the air.
 */

const EMBERS = [
  'D2: A3 D4 F4 | Bb1: F3 A3 D4 | G2: Bb3 D4 F4 | A1: A3 D4 E4, A1: A3 C#4 E4',
  'D2: A3 D4 F4 | C2: G3 C4 E4 | Bb1: F3 A3 D4 | A1: G3 Bb3 C#4 E4',
].join(' | ');
const EMBERS_TUNE = [
  'A3:3 D4:.5 E4:.5 | F4:3 E4:.5 D4:.5 | Bb3:2 D4:1 F4:1 | D4:2 C#4:2',
  'A4:3 G4:.5 F4:.5 | E4:1 D4:.5 E4:.5 G4:2 | F4:2 E4:1 D4:1 | C#4:3 A3:1',
].join(' | ');

/** The same two far-away chords as in the main theme, but on the dark side. */
const FURNACE = [
  'Bb1: F3 A3 D4 F4 | C2: G3 C4 E4 G4 | D2: A3 D4 F4 A4 | C2: A3 C4 F4 A4',
  'G2: Bb3 D4 F4 | F2: A3 D4 F4 | Eb2: G3 Bb3 D4 G4 | A1: G3 D4 E4 A4, A1: G3 C#4 E4 A4',
].join(' | ');
const FURNACE_TUNE = [
  'A4:3 G4:.5 F4:.5 | E4:2 G4:2 | F4:3 E4:.5 D4:.5 | C5:4',
  'Bb4:2 A4:1 G4:1 | A4:3 F4:1 | G4:2 F4:1 D4:1 | D4:2 C#4:2',
].join(' | ');

/** What the strings answer when the cello stops to breathe. */
const EMBERS_ANSWER = [
  '-:4 | -:2 A4:1 G4:1 | F4:3 -:1 | -:2 E4:1.5 -:.5',
  '-:4 | -:2 C5:2 | A4:2 G4:1 F4:1 | E4:3 -:1',
].join(' | ');

/** Under the ash, for a moment, the world is not angry but golden. */
const GOLD = [
  'F2: A3 C4 F4 G4 | C2: G3 C4 E4 | D2: A3 D4 F4 | Bb1: F3 Bb3 D4',
  'F2: A3 C4 F4 | A1: E3 A3 C4 E4 | Bb1: F3 Bb3 D4 | A1: A3 D4 E4, A1: A3 C#4 E4',
].join(' | ');
const GOLD_TUNE = [
  'C5:3 A4:.5 C5:.5 | E5:2 D5:1 C5:1 | F5:3 E5:.5 D5:.5 | D5:2.5 -:.5 C5:1',
  'A5:3 G5:.5 F5:.5 | E5:2.5 -:.5 C5:1 | D5:2 F5:1 E5:1 | D5:2 C#5:2',
].join(' | ');

const SMOLDERING = 'D2: A3 D4 F4 | D2: Bb3 D4 F4 | D2: A3 D4 F4 | D2: Bb3 D4 G4';

const heart: Part = { play: 'drum', beats: [0, 0.5], gain: 0.4 };
const ground: Part = { play: 'bass', on: 'basses', gain: 0.74 };
/** Low strings that pull at the same few notes again and again. */
const pull: Part = {
  play: 'pattern',
  on: 'harp',
  steps: 8,
  order: [0, 1, 2, 1, 0, 2, 1, 2],
  shift: -12,
  gain: 0.36,
  walks: true,
};
const glow: Part = { play: 'chords', on: 'halo', voicing: 'high', gain: 0.24 };
const strings: Part = {
  play: 'chords',
  on: 'strings',
  voicing: 'wide',
  gain: [0.22, 0.42],
  tone: [600, 1500],
  from: 0.2,
};
const sparks: Part = {
  play: 'pattern',
  on: 'harp',
  steps: 16,
  order: [5, null, 3, 4, null, 2, 3, null, 4, null, 5],
  shift: 12,
  gain: 0.15,
  walks: true,
  from: 0.4,
};
const choir: Part = { play: 'chords', on: 'choir', gain: [0.2, 0.46], tone: [900, 2600], from: 0.6 };
const cello = (notes: string, gain: number): Part => ({ play: 'solo', on: 'cello', notes, gain });
const stones: Part = {
  play: 'pattern',
  on: 'bowls',
  steps: 1,
  order: [2, 4, 3],
  shift: 12,
  gain: 0.24,
  when: 'chorus',
};
const quietSky: Part = { play: 'chords', on: 'halo', shift: 12, gain: 0.16, when: 'resting' };
/** The main theme once more. In the shade it sounds almost friendly. */
const MEMORY = 'A4:3 D5:.5 E5:.5 | F5:3.5 -:.5 | E5:3 D5:.5 F5:.5 | D5:4';
const memory: Part = {
  play: 'solo',
  on: 'flute',
  notes: MEMORY,
  gain: 0.42,
  when: 'resting',
};
const danger = dangerIn(4);
const always: readonly Part[] = [ground, stones, quietSky, ...danger];

const sections: readonly Section[] = [
  { harmony: SMOLDERING, parts: [...always, heart, pull, glow, strings, memory] },
  {
    harmony: EMBERS,
    parts: [...always, heart, pull, glow, cello(EMBERS_TUNE, 0.6), strings, sparks],
  },
  {
    harmony: FURNACE,
    slowing: 0.1,
    parts: [
      ...always,
      heart,
      pull,
      { ...glow, gain: 0.34 },
      cello(FURNACE_TUNE, 0.6),
      { ...strings, gain: [0.3, 0.52], tone: [1000, 2600] },
      sparks,
      choir,
      { play: 'solo', on: 'voice', notes: FURNACE_TUNE, shift: 12, gain: 0.3, from: 0.8 },
      { play: 'tune', on: 'strings', notes: FURNACE_TUNE, shift: 12, gain: [0.2, 0.44], tone: 3600, from: 1 },
    ],
  },
  // The drum lets go, and you notice how heavy it was.
  {
    harmony: SMOLDERING,
    parts: [...always, { ...glow, gain: [0.3, 0.16] }, { ...strings, gain: 0.16, tone: 700 }, memory],
  },
  {
    harmony: GOLD,
    parts: [
      ...always,
      { ...glow, gain: 0.3 },
      { play: 'tune', on: 'horns', notes: GOLD_TUNE, shift: -12, gain: [0.6, 0.8] },
      { ...strings, gain: [0.2, 0.4], tone: [1000, 2600] },
      sparks,
      { ...choir, gain: [0.1, 0.34] },
      { play: 'solo', on: 'voice', notes: GOLD_TUNE, gain: 0.3, from: 0.8 },
    ],
  },
  {
    harmony: EMBERS,
    parts: [
      ...always,
      heart,
      pull,
      glow,
      cello(EMBERS_TUNE, 0.56),
      { play: 'tune', on: 'strings', notes: EMBERS_ANSWER, gain: 0.3, tone: 1600 },
      strings,
      sparks,
      choir,
    ],
  },
  {
    harmony: FURNACE,
    slowing: 0.14,
    parts: [
      ...always,
      { ...heart, beats: [0, 0.5, 2.5] },
      pull,
      { ...glow, gain: 0.34 },
      cello(FURNACE_TUNE, 0.6),
      { play: 'chords', on: 'horns', gain: [0.12, 0.34], from: 0.4 },
      { ...strings, gain: [0.3, 0.52], tone: [1000, 3000] },
      sparks,
      choir,
      { play: 'tune', on: 'strings', notes: FURNACE_TUNE, shift: 12, gain: [0.2, 0.44], tone: 3600, from: 1 },
    ],
  },
  {
    harmony: `${SMOLDERING} | ${SMOLDERING}`,
    parts: [
      { ...ground, gain: [0.6, 0.3] },
      { ...glow, gain: [0.26, 0.1] },
      stones,
      quietSky,
      ...danger,
      { ...memory, notes: `-:4 | -:4 | -:4 | -:4 | ${MEMORY}` },
    ],
  },
];

export const lava: Piece = {
  beatSeconds: 60 / 58,
  beatsPerBar: 4,
  echoBeats: 0.75,
  sections,
  repeatFrom: 1,
  breath: 0.02,
  answers: true,
};
