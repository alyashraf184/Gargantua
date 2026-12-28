import type { Part, Piece, Section } from '../score';
import { dangerIn } from './danger';
import { ABOVE, ANSWER, ANSWER_TUNE, BREATHING } from './theme';

/**
 * The way from the star map to a planet. This is the main theme with the wind in
 * its hair: the same key and the same family of chords, half again as fast.
 *
 * The harp runs all the time, and gets softer when the ship brakes. Every singing
 * stone on the way brings more players along. And when the planet comes into view,
 * the music jumps to its last section, the great one.
 */

const LIFTOFF = 'D2: A3 D4 E4 | D2: A3 D4 F#4';

/** The bass walks down, step by step, while the tune climbs. */
const OPEN = [
  'D2: F#3 A3 D4 E4 | C#2: E3 A3 C#4 E4 | B1: F#3 A3 B3 D4 | A1: F#3 A3 B3 D4',
  'G2: F#3 A3 B3 D4 | F#2: A3 D4 E4 | E2: G3 B3 D4 E4 | A1: G3 A3 D4 E4, A1: G3 A3 C#4 E4',
].join(' | ');
const OPEN_TUNE = [
  'D5:3 E5:.5 F#5:.5 | E5:4 | F#5:3 G5:.5 A5:.5 | A5:2 F#5:2',
  'B5:3 A5:.5 F#5:.5 | A5:2 E5:2 | G5:3 F#5:.5 E5:.5 | D5:2 C#5:2',
].join(' | ');
/** The same, for somebody who has to breathe. */
const OPEN_SUNG = [
  'D5:3 E5:.5 F#5:.5 | E5:3 -:1 | F#5:3 G5:.5 A5:.5 | A5:2 F#5:1.5 -:.5',
  'B5:3 A5:.5 F#5:.5 | A5:2 E5:1.5 -:.5 | G5:3 F#5:.5 E5:.5 | D5:2 C#5:1.5 -:.5',
].join(' | ');
/** What the cello says in between, while the tune holds its long notes. */
const OPEN_BELOW = [
  '-:1 A3:1 F#3:2 | -:1 C#4:1 A3:2 | -:1 B3:1 F#3:2 | -:1 D4:1 A3:2',
  '-:1 B3:1 D4:2 | -:1 A3:1 D4:2 | -:1 B3:1 E4:2 | D4:2 C#4:2',
].join(' | ');

/** For a moment, the light goes away, and everything feels larger. */
const WONDER = [
  'G2: Bb3 D4 F4 A4 | Bb1: F3 A3 D4 | F2: A3 C4 E4 G4 | C2: G3 C4 D4 E4',
  'G2: Bb3 D4 F4 A4 | Eb2: G3 Bb3 D4 F4 | Bb1: F3 A3 D4 F4 | A1: G3 D4 E4, A1: G3 C#4 E4',
].join(' | ');
const WONDER_TUNE = [
  'D5:3 C5:.5 D5:.5 | F5:3.5 -:.5 | E5:3 D5:.5 C5:.5 | G5:3.5 -:.5',
  'A5:3 G5:.5 F5:.5 | G5:2 Bb5:2 | A5:3 F5:1 | E5:2 C#5:1.5 -:.5',
].join(' | ');
/** Only the first look around the corner. The whole thing comes later. */
const GLIMPSE = 'G2: Bb3 D4 F4 A4 | Bb1: F3 A3 D4 | F2: A3 C4 E4 G4 | A1: G3 D4 E4, A1: G3 C#4 E4';
const GLIMPSE_TUNE = 'D5:3 C5:.5 D5:.5 | F5:3.5 -:.5 | E5:3 D5:.5 C5:.5 | E5:2 C#5:1.5 -:.5';

/** Two chords from far away, and then the way opens. */
const ARRIVAL = [
  'Bb1: F3 Bb3 D4 F4, C2: G3 C4 E4 G4 | D2: F#3 A3 D4 E4 | B1: F#3 A3 B3 D4 | G2: F#3 A3 B3 D4',
  BREATHING,
  BREATHING,
].join(' | ');
const ARRIVAL_TUNE = [
  'D4:1 F4:1 E4:1 G4:1 | A4:3 D5:.5 E5:.5 | F#5:4 | D5:3 C#5:.5 B4:.5',
  'A4:4 | -:4 | -:4 | -:4',
].join(' | ');
const ARRIVAL_SUNG = [
  'D4:1 F4:1 E4:1 G4:1 | A4:3 D5:.5 E5:.5 | F#5:3.5 -:.5 | D5:3 C#5:.5 B4:.5',
  'A4:3 -:1 | -:4 | -:4 | -:4',
].join(' | ');
/** The first notes of the theme, remembered while the planet fills the window. */
const MEMORY = '-:4 | -:4 | -:4 | -:4 | -:4 | A4:3 D5:.5 E5:.5 | F#5:4 | -:4';

/** Three, three, two. The echo fills the gaps, so it sounds twice as busy as it is. */
const RUNNING = [0, 2, 4, 1, 3, 5, 4, 2];
/** Up and down again, like the shadow of a bird over hills. */
const RACING = [0, 1, 2, 4, 3, 2, 1, 2, 3, 5, 4, 3, 2, 3, 1, 2];
/** A hand that runs over the whole harp and back. */
const WAVE = [0, 1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2, 1];

const ground: Part = { play: 'bass', on: 'basses', gain: 0.6 };
const glow: Part = { play: 'chords', on: 'halo', voicing: 'high', gain: 0.2 };
const running: Part = { play: 'pattern', on: 'harp', steps: 8, order: RUNNING, gain: 0.34, walks: true };
const racing: Part = {
  play: 'pattern',
  on: 'piano',
  steps: 16,
  order: RACING,
  gain: 0.2,
  walks: true,
  from: 0.2,
};
const beat: Part = { play: 'drum', beats: [0, 1.5, 3], gain: 0.24, walks: true };
/** With this one, the beat turns into a gallop. */
const gallop: Part = { play: 'drum', beats: [0.75, 2.25, 3.5], gain: 0.22, walks: true, from: 0.4 };
const strings: Part = {
  play: 'chords',
  on: 'strings',
  voicing: 'wide',
  gain: [0.14, 0.28],
  tone: [900, 1800],
};
const choir: Part = { play: 'chords', on: 'choir', gain: [0.12, 0.28], tone: 2800, from: 0.4 };
const stars: Part = { play: 'sparkle', on: 'bells', perBar: 1, shift: 24, gain: 0.12 };
/** Everybody who plays in every section. */
const always: readonly Part[] = [ground, glow, running, beat, strings, ...dangerIn(4)];

/** @param lead plays the tune alone, before the others join in */
const open = (lead: Part): Section => ({
  harmony: OPEN,
  parts: [
    ...always,
    racing,
    gallop,
    lead,
    { play: 'solo', on: 'cello', notes: OPEN_BELOW, gain: 0.38, from: 0.2 },
    { play: 'tune', on: 'strings', notes: OPEN_TUNE, gain: [0.42, 0.62], tone: 3600, from: 0.2 },
    { play: 'tune', on: 'horns', notes: OPEN_TUNE, shift: -12, gain: [0.44, 0.7], from: 0.4 },
    choir,
    stars,
  ],
});

const wonder = (harmony: string, notes: string): Section => ({
  harmony,
  parts: [
    ...always,
    { play: 'solo', on: 'voice', notes, gain: 0.38 },
    { play: 'tune', on: 'strings', notes, shift: -12, gain: [0.4, 0.6], tone: 2200, from: 0.2 },
    { ...choir, gain: [0.14, 0.32], from: 0.2 },
    racing,
    gallop,
    { play: 'chords', on: 'horns', gain: [0.05, 0.3], from: 0.4 },
    stars,
  ],
});

/** The main theme, as fast as the ship. */
const soaring = (slowing: number): Section => ({
  harmony: ANSWER,
  slowing,
  parts: [
    ...always,
    racing,
    gallop,
    { play: 'tune', on: 'strings', notes: ANSWER_TUNE, gain: 0.94, tone: 5000 },
    { play: 'tune', on: 'strings', notes: ANSWER_TUNE, shift: -12, gain: 0.5, tone: 2600 },
    { play: 'tune', on: 'horns', notes: ANSWER_TUNE, shift: -12, gain: 0.84, from: 0.2 },
    { play: 'tune', on: 'strings', notes: ANSWER_TUNE, shift: 12, gain: 0.44, tone: 6000, from: 0.4 },
    { play: 'solo', on: 'voice', notes: ABOVE, gain: 0.27, from: 0.4 },
    { ...choir, gain: [0.2, 0.34] },
    { ...stars, perBar: 2.5 },
  ],
});

const arrival: Section = {
  harmony: ARRIVAL,
  arrives: true,
  parts: [
    { ...ground, gain: [0.8, 0.5] },
    glow,
    { play: 'pattern', on: 'harp', steps: 16, order: WAVE, gain: [0.34, 0.2] },
    { play: 'solo', on: 'voice', notes: ARRIVAL_SUNG, gain: 0.36 },
    { play: 'tune', on: 'strings', notes: ARRIVAL_TUNE, gain: 0.96, tone: 5000 },
    { play: 'tune', on: 'strings', notes: ARRIVAL_TUNE, shift: 12, gain: 0.62, tone: 6500 },
    { play: 'tune', on: 'horns', notes: ARRIVAL_TUNE, shift: -12, gain: 0.96 },
    { play: 'chords', on: 'choir', gain: [0.42, 0.14], tone: [4200, 1800] },
    { play: 'chords', on: 'strings', gain: [0.42, 0.14], tone: [2800, 1200] },
    { play: 'drum', beats: [0, 2], gain: [0.46, 0] },
    { play: 'tune', on: 'piano', notes: MEMORY, gain: 0.9 },
    { ...stars, perBar: 3, gain: 0.16 },
  ],
};

const sections: readonly Section[] = [
  {
    harmony: LIFTOFF,
    parts: [...always, { play: 'surge', beats: 8, gain: 0.6 }, { ...stars, perBar: 3 }],
  },
  open({ play: 'solo', on: 'flute', notes: OPEN_SUNG, gain: 0.52 }),
  wonder(GLIMPSE, GLIMPSE_TUNE),
  soaring(0),
  open({ play: 'solo', on: 'cello', notes: OPEN_SUNG, shift: -12, gain: 0.5 }),
  wonder(WONDER, WONDER_TUNE),
  soaring(0.1),
  // A long look out of the window, before everything starts again.
  {
    harmony: `${BREATHING} | ${BREATHING}`,
    parts: [
      { ...ground, gain: [0.6, 0.4] },
      glow,
      { ...running, gain: [0.3, 0.42] },
      ...dangerIn(4),
      { play: 'tune', on: 'piano', notes: 'A4:3 D5:.5 E5:.5 | G5:4 | A4:3 D5:.5 E5:.5 | Bb4:4', gain: 0.8 },
      { ...strings, gain: [0.1, 0.3] },
      { play: 'surge', beats: 6, gain: 0.5 },
      { ...stars, perBar: 2.5 },
    ],
  },
  arrival,
];

export const flight: Piece = {
  // One and a half times as fast as the main theme.
  beatSeconds: 60 / 99,
  beatsPerBar: 4,
  echoBeats: 0.75,
  sections,
  repeatFrom: 1,
  breath: 0.012,
  answers: true,
};
