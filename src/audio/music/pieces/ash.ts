import type { Part, Piece, Section } from '../score';
import { dangerIn } from './danger';

/**
 * LP 791-18 d. Music for ground that cannot sit still: every bar limps along in
 * three, three and two, like a big animal with a funny walk. When the mountain
 * opens, the whole orchestra stands on top of it. Then somebody holds their breath.
 */

const RESTLESS = [
  'D2: A3 D4 F4 | D2: A3 C4 F4 | G2: Bb3 D4 F4 | A1: A3 C4 E4',
  'Bb1: F3 A3 D4 | F2: A3 C4 F4 | C2: G3 C4 E4 | D2: A3 D4 F4',
  'D2: A3 D4 F4 | D2: A3 C4 F4 | G2: Bb3 D4 F4 | C2: G3 Bb3 E4',
  'F2: A3 C4 F4 | Bb1: F3 Bb3 D4 | A1: E3 A3 C#4 | D2: A3 D4 F4',
].join(' | ');
/** It limps as well. Long, long, short. */
const RESTLESS_TUNE = [
  'D5:1.5 F5:1.5 E5:1 | C5:1.5 A4:2 -:.5 | Bb4:1.5 D5:1.5 F5:1 | E5:3 -:1',
  'D5:1.5 F5:1.5 A5:1 | G5:1.5 F5:1.5 C5:1 | E5:1.5 G5:1.5 E5:1 | D5:3.5 -:.5',
  'D5:1.5 F5:1.5 E5:1 | C5:1.5 A4:1.5 C5:1 | D5:1.5 F5:1.5 Bb5:1 | G5:3 E5:1',
  'A5:1.5 F5:1.5 C5:1 | D5:1.5 F5:1.5 D5:1 | E5:1.5 C#5:1.5 A4:1 | D5:3.5 -:.5',
].join(' | ');

/** The mountain opens, and it is beautiful. */
const FIRE = [
  'Bb1: F3 Bb3 D4 F4 | C2: G3 C4 E4 | D2: A3 D4 F4 | D2: A3 C4 F4',
  'Bb1: F3 Bb3 D4 F4 | C2: G3 C4 E4 | F2: A3 C4 F4 | A1: A3 C#4 E4',
  'Bb1: F3 Bb3 D4 F4 | C2: G3 C4 E4 | D2: A3 D4 F4 | G2: Bb3 D4 G4',
  'Eb2: G3 Bb3 D4 | F2: A3 C4 F4 | A1: A3 D4 E4 | A1: A3 C#4 E4',
].join(' | ');
const FIRE_TUNE = [
  'F5:3 D5:1 | E5:1.5 G5:1.5 C6:1 | A5:4 | -:1 A5:1 G5:1 F5:1',
  'F5:1.5 D5:1.5 F5:1 | G5:1.5 E5:1.5 G5:1 | A5:3 C6:1 | C#6:3 -:1',
  'D6:3 Bb5:1 | C6:1.5 G5:1.5 E5:1 | F5:1.5 A5:1.5 D6:1 | Bb5:3 G5:1',
  'G5:1.5 Bb5:1.5 D6:1 | C6:3 A5:1 | A5:1.5 E5:1.5 D5:1 | E5:3 -:1',
].join(' | ');

/** Ash falls like snow. Everything sounds far away. */
const HUSH = [
  'Bb1: F3 A3 D4 | F2: A3 C4 E4 | G2: Bb3 D4 F4 | D2: A3 C4 F4',
  'Eb2: G3 Bb3 D4 | Bb1: F3 A3 D4 | G2: Bb3 D4 F4 | A1: E3 A3 D4',
].join(' | ');
const HUSH_TUNE = [
  'A5:2 F5:1 D5:1 | E5:3 C5:1 | D5:1.5 F5:1.5 A5:1 | C5:3 -:1',
  'G5:2 D5:1 Bb4:1 | A4:3 D5:1 | F5:1.5 D5:1.5 Bb4:1 | A4:3.5 -:.5',
].join(' | ');

const EMPTY = 'D2: A3 D4 F4 | D2: A3 C4 F4 | Bb1: F3 A3 D4 | A1: E3 A3 D4';
/** The main theme, very far away. */
const MEMORY = 'A4:3 D5:.5 E5:.5 | F5:3 -:1 | A5:3 F5:.5 E5:.5 | D5:3 -:1';
const SILENCE = '-:4 | -:4 | -:4 | -:4';

const ground: Part = { play: 'bass', on: 'basses', gain: 0.58 };
const glow: Part = { play: 'chords', on: 'halo', voicing: 'wide', gain: 0.28, tone: 1500 };
/** The funny walk: one-two-three, one-two-three, one-two. */
const limp: Part = {
  play: 'pattern',
  on: 'kalimba',
  steps: 8,
  order: [0, 2, 3, 1, 2, 3, 0, 2],
  gain: 0.54,
  walks: true,
};
/** Bubbles that rise and burst. */
const bubbles: Part = {
  play: 'pattern',
  on: 'harp',
  steps: 8,
  order: [3, null, null, 4, null, null, 5, null],
  gain: 0.4,
  from: 0.2,
};
const heart: Part = { play: 'drum', beats: [0, 1.5, 3], gain: 0.3, from: 0.4 };
const strings: Part = {
  play: 'chords',
  on: 'strings',
  voicing: 'wide',
  gain: [0.14, 0.32],
  tone: [700, 2200],
  from: 0.6,
};
const sparks: Part = { play: 'sparkle', on: 'bells', perBar: 0.8, shift: 24, gain: 0.2 };
const stones: Part = { play: 'pattern', on: 'bowls', steps: 1, order: [0, 2, 1, 3], shift: 12, gain: 0.2, when: 'chorus' };
const quietSky: Part = { play: 'chords', on: 'halo', shift: 12, gain: 0.14, when: 'resting' };
const memory: Part = { play: 'solo', on: 'flute', notes: MEMORY, gain: 0.3, when: 'resting' };
const always: readonly Part[] = [ground, glow, stones, quietSky, ...dangerIn(4)];

const sections: readonly Section[] = [
  { harmony: `${EMPTY} | ${EMPTY}`, parts: [...always, limp, bubbles, sparks, { ...memory, notes: `${MEMORY} | ${SILENCE}` }] },
  {
    harmony: RESTLESS,
    parts: [
      ...always,
      limp,
      { play: 'solo', on: 'cello', notes: RESTLESS_TUNE, shift: -12, gain: 0.7 },
      bubbles,
      heart,
      strings,
      sparks,
    ],
  },
  {
    harmony: RESTLESS,
    parts: [
      ...always,
      { ...limp, order: [0, 2, 3, 1, 3, 4, 2, 3] },
      { play: 'solo', on: 'flute', notes: RESTLESS_TUNE, gain: 0.54 },
      { play: 'chords', on: 'choir', gain: [0.1, 0.26], tone: [700, 1700], from: 0.6 },
      bubbles,
      heart,
      strings,
      sparks,
      { play: 'surge', beats: 6, gain: 0.3 },
    ],
  },
  {
    harmony: FIRE,
    arrives: true,
    parts: [
      ...always,
      { ...limp, order: [0, 2, 3, 1, 3, 4, 2, 3] },
      { play: 'tune', on: 'strings', notes: FIRE_TUNE, shift: -12, gain: [0.78, 0.96], tone: 3000 },
      { play: 'chords', on: 'choir', gain: [0.24, 0.42], tone: [1100, 2400], from: 0.6 },
      bubbles,
      { ...heart, beats: [0, 1.5, 3, 3.5], gain: 0.4 },
      { play: 'tune', on: 'horns', notes: FIRE_TUNE, shift: -24, gain: [0.46, 0.62], from: 0.8 },
      { play: 'tune', on: 'strings', notes: FIRE_TUNE, gain: 0.34, tone: 4600, from: 1 },
      sparks,
    ],
  },
  {
    harmony: HUSH,
    parts: [
      { ...ground, gain: [0.46, 0.36] },
      { ...glow, voicing: 'high', gain: [0.4, 0.28] },
      { play: 'tune', on: 'piano', notes: HUSH_TUNE, gain: 1.2 },
      { play: 'chords', on: 'choir', gain: [0.08, 0.18], tone: 900, from: 0.2 },
      { ...sparks, perBar: 1.4 },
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
      { ...limp, gain: [0.12, 0.4] },
      bubbles,
      sparks,
      stones,
      quietSky,
      { ...memory, notes: `${SILENCE} | ${MEMORY}` },
      ...dangerIn(4),
    ],
  },
];

export const ash: Piece = {
  beatSeconds: 60 / 104,
  beatsPerBar: 4,
  echoBeats: 1.5,
  sections,
  repeatFrom: 1,
  breath: 0.02,
  answers: true,
};
