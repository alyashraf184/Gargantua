import type { Part, Piece, Section } from '../score';
import { dangerIn } from './danger';

/**
 * TRAPPIST-1 g. A sea song for a planet without a sea: the harp runs like the
 * wind and never arrives, and the tune jumps up on every gust and sails down.
 */

const GUSTS = [
  'B1: F#3 B3 D4 F#4 | G2: D3 F#3 B3 D4 | D2: F#3 A3 D4 E4 | A1: E3 A3 C#4 E4',
  'B1: F#3 B3 D4 F#4 | E2: G3 B3 D4 F#4 | G2: D3 F#3 B3 D4 | F#2: F#3 B3 C#4 E4, F#2: F#3 A#3 C#4 E4',
].join(' | ');
const GUSTS_TUNE = [
  'B4:2 F#5:4 | E5:1 F#5:1 D5:4 | A4:2 F#5:3 E5:1 | E5:4 C#5:1 D5:1',
  'B4:2 F#5:4 | G5:1 A5:1 B5:4 | A5:2 F#5:2 D5:2 | E5:3 C#5:3',
].join(' | ');
/** The same way, but this time the wind sets you down softly. */
const LANDING = [
  'B1: F#3 B3 D4 F#4 | G2: D3 F#3 B3 D4 | D2: F#3 A3 D4 E4 | A1: E3 A3 C#4 E4',
  'G2: D3 G3 B3 F#4 | E2: G3 B3 D4 F#4 | F#2: F#3 B3 C#4 E4, F#2: F#3 A#3 C#4 E4 | B1: F#3 B3 D4 F#4',
].join(' | ');
const LANDING_TUNE = [
  'B4:2 F#5:4 | E5:1 F#5:1 D5:4 | A4:2 F#5:3 E5:1 | E5:4 C#5:1 D5:1',
  'B5:4 A5:1 F#5:1 | G5:1 F#5:1 D5:4 | E5:3 C#5:3 | B4:6',
].join(' | ');

/** Up here the clouds are below you, and for a while there is nothing to be afraid of. */
const RIDING = [
  'G2: D3 G3 B3 F#4 | A1: E3 A3 C#4 E4 | D2: F#3 A3 D4 F#4 | B1: F#3 A3 D4 F#4',
  'G2: D3 G3 B3 F#4 | E2: G3 B3 D4 F#4 | A1: E3 A3 D4 E4 | A1: E3 A3 C#4 E4',
].join(' | ');
const RIDING_TUNE = [
  'B5:4 A5:1 F#5:1 | E5:4 F#5:1 G5:1 | A5:3 F#5:3 | D5:4 F#5:2',
  'B5:3 D6:3 | C#6:1 B5:2 F#5:3 | A5:4 G5:1 E5:1 | E5:4 C#5:2',
].join(' | ');
/** The same, for somebody who has to breathe. */
const RIDING_SUNG = [
  'B5:4 A5:1 F#5:1 | E5:3.5 -:.5 F#5:1 G5:1 | A5:3 F#5:2.5 -:.5 | D5:3.5 -:.5 F#5:2',
  'B5:3 D6:2.5 -:.5 | C#6:1 B5:2 F#5:2.5 -:.5 | A5:4 G5:1 E5:1 | E5:4 C#5:1.5 -:.5',
].join(' | ');

/** In the middle of every storm there is a place without any wind. */
const EYE = [
  'G2: D3 F#3 B3 C#4 | G2: D3 F#3 B3 C#4 | F#2: E3 A3 C#4 | F#2: E3 A3 C#4',
  'G2: D3 F#3 B3 C#4 | B1: F#3 A3 D4 | E2: G3 B3 D4 | F#2: F#3 B3 C#4, F#2: F#3 A#3 C#4',
].join(' | ');
const EYE_TUNE = [
  'F#5:5 -:1 | -:2 B4:2 C#5:2 | E5:5 -:1 | -:2 A4:2 C#5:2',
  'C#5:3 B4:3 | D5:4 F#5:1.5 -:.5 | E5:3 D5:3 | C#5:5 -:1',
].join(' | ');

const HOVERING = 'B1: F#3 B3 C#4 E4 | G2: D3 F#3 B3 E4 | B1: F#3 B3 C#4 E4 | G2: D3 F#3 B3 E4';
/** The main theme, blown over from another planet. */
const MEMORY = 'A4:4 D5:1 E5:1 | F#5:5 -:1 | A5:4 F#5:1 E5:1 | D5:5 -:1';

const ground: Part = { play: 'bass', on: 'basses', gain: 0.56 };
const glow: Part = { play: 'chords', on: 'halo', voicing: 'high', gain: 0.22 };
/** It climbs in small waves, always one step ahead of itself. */
const wind: Part = {
  play: 'pattern',
  on: 'harp',
  steps: 12,
  order: [0, 1, 2, 3, 2, 3, 4, 5, 4, 3, 2, 1],
  gain: 0.27,
  walks: true,
};
const steps: Part = { play: 'drum', beats: [0, 3], gain: 0.2, walks: true };
const strings: Part = {
  play: 'chords',
  on: 'strings',
  voicing: 'wide',
  gain: [0.16, 0.3],
  tone: [900, 2000],
  from: 0.2,
};
/** With this one, the wind gets a second hand. */
const whirl: Part = {
  play: 'pattern',
  on: 'kalimba',
  steps: 6,
  order: [2, 4, 3, 5, 4, 3],
  gain: 0.2,
  walks: true,
  from: 0.4,
};
const choir: Part = { play: 'chords', on: 'choir', gain: [0.14, 0.32], tone: 2600, from: 0.8 };
const spray: Part = { play: 'sparkle', on: 'bells', perBar: 0.8, shift: 24, gain: 0.1 };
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
const memory: Part = { play: 'solo', on: 'flute', notes: MEMORY, gain: 0.4, when: 'resting' };
const always: readonly Part[] = [ground, glow, wind, stones, quietSky, ...dangerIn(6)];

const flute = (notes: string): Part => ({ play: 'solo', on: 'flute', notes, gain: 0.44 });
const cello = (notes: string, from?: number): Part => ({
  play: 'solo',
  on: 'cello',
  notes,
  shift: -12,
  gain: 0.38,
  from,
});

const sections: readonly Section[] = [
  { harmony: HOVERING, parts: [...always, strings, spray, memory] },
  { harmony: GUSTS, parts: [...always, steps, flute(GUSTS_TUNE), strings, whirl, spray] },
  {
    harmony: LANDING,
    parts: [
      ...always,
      steps,
      { play: 'tune', on: 'strings', notes: LANDING_TUNE, gain: [0.5, 0.66], tone: 3200 },
      cello(LANDING_TUNE, 0.6),
      strings,
      whirl,
      choir,
    ],
  },
  {
    harmony: RIDING,
    parts: [
      ...always,
      steps,
      { play: 'solo', on: 'voice', notes: RIDING_SUNG, shift: -12, gain: 0.38 },
      { play: 'tune', on: 'strings', notes: RIDING_TUNE, shift: -12, gain: [0.3, 0.5], tone: 2400, from: 0.2 },
      { ...strings, gain: [0.2, 0.4], tone: [1100, 2800] },
      { play: 'tune', on: 'horns', notes: RIDING_TUNE, shift: -24, gain: [0.3, 0.5], from: 0.6 },
      whirl,
      choir,
      spray,
    ],
  },
  {
    harmony: LANDING,
    slowing: 0.12,
    parts: [
      ...always,
      steps,
      cello(LANDING_TUNE),
      { play: 'tune', on: 'strings', notes: LANDING_TUNE, gain: [0.34, 0.5], tone: 3600, from: 0.6 },
      { play: 'tune', on: 'strings', notes: LANDING_TUNE, shift: 12, gain: 0.26, tone: 5000, from: 1 },
      strings,
      whirl,
      choir,
      spray,
    ],
  },
  {
    harmony: EYE,
    parts: [
      { ...ground, gain: [0.4, 0.3] },
      { ...glow, gain: [0.32, 0.2] },
      { play: 'tune', on: 'piano', notes: EYE_TUNE, gain: 0.9 },
      { play: 'solo', on: 'voice', notes: EYE_TUNE, gain: 0.24, from: 0.8 },
      { ...strings, gain: [0.08, 0.2], tone: 1200 },
      { ...spray, perBar: 1.4 },
      stones,
      quietSky,
      ...dangerIn(6),
    ],
  },
  {
    harmony: `${HOVERING} | ${HOVERING}`,
    parts: [
      { ...ground, gain: [0.3, 0.5] },
      { ...glow, gain: [0.14, 0.26] },
      { ...wind, gain: [0.08, 0.28] },
      spray,
      stones,
      quietSky,
      ...dangerIn(6),
      { ...memory, notes: `-:6 | -:6 | -:6 | -:6 | ${MEMORY}` },
    ],
  },
];

export const storm: Piece = {
  beatSeconds: 0.31,
  beatsPerBar: 6,
  echoBeats: 1.5,
  sections,
  repeatFrom: 1,
  breath: 0.02,
  answers: true,
};
