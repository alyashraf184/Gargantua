import type { Part, Piece, Section } from '../score';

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
};
const glow: Part = { play: 'chords', on: 'halo', gain: 0.24 };
const strings: Part = {
  play: 'chords',
  on: 'strings',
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
  from: 0.4,
};
const choir: Part = { play: 'chords', on: 'choir', gain: [0.2, 0.46], tone: [900, 2600], from: 0.6 };
const cello = (notes: string, gain: number): Part => ({ play: 'solo', on: 'cello', notes, gain });

const sections: readonly Section[] = [
  { harmony: SMOLDERING, parts: [heart, ground, pull, glow, strings] },
  {
    harmony: EMBERS,
    parts: [heart, ground, pull, glow, cello(EMBERS_TUNE, 0.6), strings, sparks],
  },
  {
    harmony: FURNACE,
    parts: [
      heart,
      ground,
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
  { harmony: EMBERS, parts: [heart, ground, pull, glow, cello(EMBERS_TUNE, 0.5), strings, sparks, choir] },
  { harmony: SMOLDERING, parts: [{ ...heart, gain: [0.4, 0.2] }, { ...ground, gain: [0.7, 0.4] }, glow] },
];

export const lava: Piece = {
  beatSeconds: 60 / 58,
  beatsPerBar: 4,
  echoBeats: 0.75,
  sections,
  repeatFrom: 0,
};
