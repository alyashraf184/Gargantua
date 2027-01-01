import type { Part, Piece, Section } from '../score';
import { dangerIn } from './danger';

/**
 * TRAPPIST-1 e. A lullaby for a sunset that never ends: warm, close, and in a
 * rocking six. It begins with a kalimba, a felt piano and a glow.
 *
 * The kalimba walks with the player. When they stand still, it nearly stops.
 */

const SUNSET = [
  'G2: D3 B3 D4 A4 | F#2: D3 A3 D4 A4 | E2: D3 B3 E4 G4 | C2: E3 B3 D4 G4',
  'B1: D3 G3 D4 G4 | A1: C3 G3 B3 E4 | C2: Eb3 A3 C4 G4 | D2: D3 A3 C4 G4, D2: D3 A3 C4 F#4',
].join(' | ');
/** The same way again, but this time it comes home. */
const HOME = [
  'G2: D3 B3 D4 A4 | F#2: D3 A3 D4 A4 | E2: D3 B3 E4 G4 | C2: E3 B3 D4 G4',
  'B1: D3 G3 D4 G4 | A1: C3 G3 B3 E4 | C2: Eb3 A3 C4 G4 | G2: D3 B3 D4 G4',
].join(' | ');
const SUNSET_TUNE = [
  'D5:4 G5:1 A5:1 | F#5:6 | E5:4 G5:1 A5:1 | B5:3 G5:3',
  'D5:4 B4:1 D5:1 | E5:4 D5:1 C5:1 | Eb5:3 D5:3 | C5:3 A4:3',
].join(' | ');
const HOME_TUNE = [
  'D5:4 G5:1 A5:1 | F#5:6 | E5:4 G5:1 A5:1 | B5:3 G5:3',
  'D6:4 C6:1 B5:1 | B5:3 A5:2 E5:1 | Eb5:3 D5:2 C5:1 | B4:6',
].join(' | ');

const WANDERING = [
  'E2: D3 G3 B3 E4 | D2: D3 F#3 A3 B3 | C2: E3 G3 B3 E4 | B1: D3 G3 B3 D4',
  'A1: E3 G3 C4 E4 | G2: E3 G3 B3 E4 | F2: E3 A3 C4 E4 | D2: D3 G3 A3 C4, D2: D3 F#3 A3 C4',
].join(' | ');
const WANDERING_TUNE = [
  'B4:2 E5:2 G5:2 | F#5:4 D5:2 | E5:2 G5:2 B5:2 | A5:3 G5:3',
  'C6:4 B5:2 | G5:4 E5:2 | E5:2 A5:2 C6:2 | B5:3 A5:3',
].join(' | ');

/** The sun is a little lower now, and the music looks into another valley. */
const DUSK = [
  'Eb2: G3 Bb3 D4 F4 | Bb1: F3 Bb3 D4 F4 | C2: Eb3 G3 Bb3 Eb4 | G2: D3 G3 Bb3 D4',
  'Eb2: G3 Bb3 D4 G4 | C2: Eb3 G3 C4 G4 | A1: E3 G3 C4 E4 | D2: D3 G3 A3 C4, D2: D3 F#3 A3 C4',
].join(' | ');
const DUSK_TUNE = [
  'G5:3 F5:1 D5:2 | F5:2.5 -:.5 D5:3 | Eb5:3 D5:1 C5:2 | D5:4 -:2',
  'Bb5:3 A5:1 G5:2 | G5:2.5 -:.5 Eb5:3 | E5:2 G5:2 A5:2 | G5:3 F#5:2 -:1',
].join(' | ');

/** Hardly a tune any more. Every note gets time to look around. */
const SPARSE_TUNE = [
  '-:3 B4:2 D5:1 | A4:5 -:1 | -:3 B4:2 E5:1 | D5:5 -:1',
  '-:2 G4:1 B4:2 D5:1 | B4:3 E4:2 -:1 | C5:3 A4:2 G4:1 | A4:5 -:1',
].join(' | ');

const RESTING = 'G2: D3 B3 D4 A4 | C2: Eb3 G3 C4 D4 | G2: D3 B3 D4 A4 | C2: Eb3 G3 C4 D4';
/** The main theme, remembered while somebody sits in the dust and looks up. */
const RESTING_TUNE = 'D5:4 G5:1 A5:1 | G5:5 -:1 | B5:4 A5:1 G5:1 | D5:5 -:1';

const thumbs = (order: readonly number[], gain = 0.3): Part => ({
  play: 'pattern',
  on: 'kalimba',
  steps: 6,
  order,
  gain,
  walks: true,
});
const ROCKING = [1, 3, 2, 4, 3, 2];
const CLIMBING = [1, 2, 4, 3, 5, 4];
const WAVING = [2, 4, 3, 5, 3, 4, 1, 3, 2, 4, 2, 3];
const ground: Part = { play: 'bass', on: 'basses', gain: 0.56 };
const glow: Part = { play: 'chords', on: 'halo', voicing: 'high', gain: 0.24 };
const strings: Part = {
  play: 'chords',
  on: 'strings',
  voicing: 'wide',
  gain: [0.18, 0.3],
  tone: [900, 1700],
  from: 0.2,
};
const harp: Part = {
  play: 'pattern',
  on: 'harp',
  steps: 12,
  order: [0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1],
  gain: 0.2,
  from: 0.4,
};
const choir: Part = { play: 'chords', on: 'choir', gain: [0.16, 0.34], tone: 2600, from: 1 };
const stars: Part = { play: 'sparkle', on: 'bells', perBar: 0.6, shift: 24, gain: 0.1 };
/** Once all stones are awake, they never quite stop humming along. */
const stones: Part = {
  play: 'pattern',
  on: 'bowls',
  steps: 1,
  order: [2, 4, 3, 5],
  shift: 12,
  gain: 0.2,
  when: 'chorus',
};
const quietSky: Part = { play: 'chords', on: 'halo', shift: 12, gain: 0.14, when: 'resting' };
const memory: Part = { play: 'solo', on: 'flute', notes: RESTING_TUNE, gain: 0.42, when: 'resting' };
const danger = dangerIn(6);
/** Everybody who plays in every section. */
const always: readonly Part[] = [ground, glow, stones, quietSky, ...danger];

const piano = (notes: string): Part => ({ play: 'tune', on: 'piano', notes, gain: 1.1 });
const cello = (notes: string, from?: number): Part => ({
  play: 'solo',
  on: 'cello',
  notes,
  shift: -12,
  gain: 0.38,
  from,
});

/** Nobody can listen all the time. Here you hear the wind and your own steps. */
const silence: Section = {
  harmony: `${RESTING} | ${RESTING}`,
  parts: [
    { ...glow, gain: [0.3, 0.1] },
    { ...ground, gain: [0.3, 0.12] },
    stars,
    stones,
    quietSky,
    ...danger,
    { ...memory, notes: `-:6 | -:6 | -:6 | -:6 | ${RESTING_TUNE}` },
  ],
};

const sections: readonly Section[] = [
  { harmony: RESTING, parts: [...always, thumbs(ROCKING), strings, stars, memory] },
  { harmony: SUNSET, parts: [...always, thumbs(ROCKING), strings, piano(SUNSET_TUNE), stars] },
  {
    harmony: HOME,
    parts: [...always, thumbs(CLIMBING), strings, harp, piano(HOME_TUNE), cello(HOME_TUNE, 0.6), stars],
  },
  {
    harmony: WANDERING,
    parts: [
      ...always,
      thumbs(WAVING, 0.2),
      { play: 'tune', on: 'strings', notes: WANDERING_TUNE, gain: [0.44, 0.7], tone: [1800, 3200] },
      { play: 'pattern', on: 'piano', steps: 6, order: [0, 2, 3, 4, 3, 2], gain: 0.24 },
      strings,
      harp,
      choir,
    ],
  },
  {
    harmony: HOME,
    slowing: 0.14,
    parts: [
      ...always,
      thumbs(CLIMBING),
      { ...strings, gain: [0.34, 0.44], tone: [1500, 2600] },
      harp,
      piano(HOME_TUNE),
      { play: 'solo', on: 'voice', notes: HOME_TUNE, shift: -12, gain: 0.4, from: 0.8 },
      { play: 'tune', on: 'strings', notes: HOME_TUNE, gain: 0.36, tone: 3400, from: 0.6 },
      choir,
      { ...stars, perBar: 1.4 },
    ],
  },
  silence,
  {
    harmony: SUNSET,
    parts: [...always, piano(SPARSE_TUNE), { ...strings, tone: [700, 1300] }, harp, stars],
  },
  {
    harmony: DUSK,
    parts: [
      ...always,
      thumbs(WAVING, 0.22),
      { play: 'solo', on: 'flute', notes: DUSK_TUNE, gain: 0.5 },
      { ...strings, gain: [0.24, 0.4], tone: [900, 2400] },
      harp,
      { ...choir, from: 0.8 },
    ],
  },
  {
    harmony: HOME,
    slowing: 0.16,
    parts: [
      ...always,
      thumbs(ROCKING, 0.24),
      cello(HOME_TUNE),
      { ...strings, gain: [0.3, 0.4], tone: [1200, 2200] },
      harp,
      { play: 'tune', on: 'piano', notes: HOME_TUNE, shift: 12, gain: 0.34, from: 0.4 },
      { play: 'solo', on: 'voice', notes: HOME_TUNE, gain: 0.26, from: 0.8 },
      choir,
      stars,
    ],
  },
  silence,
];

export const twilight: Piece = {
  beatSeconds: 0.4,
  beatsPerBar: 6,
  echoBeats: 1.5,
  sections,
  // The introduction is only for the arrival.
  repeatFrom: 1,
  breath: 0.03,
  answers: true,
};

/** Which tune belongs to which section, in the same order as above. */
const TUNES: readonly (string | undefined)[] = [
  undefined, SUNSET_TUNE, HOME_TUNE, WANDERING_TUNE, HOME_TUNE, undefined, SPARSE_TUNE, DUSK_TUNE, HOME_TUNE, undefined,
];

/** No warm strings, and no thumbs on wood. Only glass, bowls, and a lot of room between the notes. */
const clear = (tune: string | undefined): readonly Part[] => [
  { play: 'bass', on: 'basses', gain: 0.4 },
  { play: 'chords', on: 'halo', voicing: 'high', gain: 0.34 },
  { play: 'pattern', on: 'bowls', steps: 1, order: [0, 2, 1, 3], gain: 0.34 },
  { play: 'pattern', on: 'harp', steps: 6, order: [0, null, 2, null, 4, null], shift: 12, gain: 0.3, walks: true, from: 0.2 },
  { play: 'pattern', on: 'bells', steps: 6, order: [null, 3, null, null, 5, null], shift: 12, gain: 0.12, from: 0.4 },
  { play: 'chords', on: 'choir', voicing: 'high', gain: 0.13, tone: 3600, from: 0.6 },
  ...(tune
    ? ([
        { play: 'tune', on: 'bells', notes: tune, shift: 12, gain: 0.5 },
        { play: 'tune', on: 'piano', notes: tune, gain: 0.5, from: 0.8 },
      ] as const)
    : []),
  { play: 'sparkle', on: 'bells', perBar: 1, shift: 24, gain: 0.1 },
  { play: 'pattern', on: 'bowls', steps: 2, order: [4, 3, 5, 4], shift: 12, gain: 0.16, from: 1 },
  ...danger,
];

/**
 * The same song as you hear it in Reality View. It has the same chords, the same tune and the
 * same clock, so both can play at the same time, and the key R only decides which one you hear.
 */
export const twilightTruth: Piece = {
  ...twilight,
  sections: sections.map((section, i) => ({ ...section, parts: clear(TUNES[i]) })),
};
