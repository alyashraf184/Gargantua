import type { Part, Piece, Section } from '../score';

/**
 * TRAPPIST-1 e. A lullaby for a sunset that never ends: warm, close, and in a
 * rocking six. It begins with a kalimba, a felt piano and a glow.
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

const RESTING = 'G2: D3 B3 D4 A4 | C2: Eb3 G3 C4 D4 | G2: D3 B3 D4 A4 | C2: Eb3 G3 C4 D4';

const thumbs: Part = {
  play: 'pattern',
  on: 'kalimba',
  steps: 6,
  order: [1, 3, 2, 4, 3, 2],
  gain: 0.3,
};
const ground: Part = { play: 'bass', on: 'basses', gain: 0.56 };
const glow: Part = { play: 'chords', on: 'halo', gain: 0.24 };
const strings: Part = {
  play: 'chords',
  on: 'strings',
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

const piano = (notes: string): Part => ({ play: 'tune', on: 'piano', notes, gain: 1.1 });

const sections: readonly Section[] = [
  { harmony: RESTING, parts: [ground, glow, thumbs, strings, stars] },
  { harmony: SUNSET, parts: [ground, glow, thumbs, strings, piano(SUNSET_TUNE), stars] },
  {
    harmony: HOME,
    parts: [
      ground,
      glow,
      thumbs,
      strings,
      harp,
      piano(HOME_TUNE),
      { play: 'solo', on: 'cello', notes: HOME_TUNE, shift: -12, gain: 0.36, from: 0.6 },
      stars,
    ],
  },
  {
    harmony: WANDERING,
    parts: [
      ground,
      { ...glow, gain: 0.3 },
      { ...thumbs, gain: 0.2 },
      { play: 'tune', on: 'strings', notes: WANDERING_TUNE, gain: [0.44, 0.7], tone: [1800, 3200] },
      { play: 'pattern', on: 'piano', steps: 6, order: [0, 2, 3, 4, 3, 2], gain: 0.24 },
      strings,
      harp,
      choir,
    ],
  },
  {
    harmony: HOME,
    parts: [
      ground,
      glow,
      thumbs,
      { ...strings, gain: [0.34, 0.44], tone: [1500, 2600] },
      harp,
      piano(HOME_TUNE),
      { play: 'solo', on: 'voice', notes: HOME_TUNE, shift: -12, gain: 0.4, from: 0.8 },
      { play: 'tune', on: 'strings', notes: HOME_TUNE, gain: 0.36, tone: 3400, from: 0.6 },
      choir,
      { ...stars, perBar: 1.4 },
    ],
  },
  // Nobody can listen all the time. Here you hear the wind and your own steps.
  { harmony: RESTING, parts: [{ ...glow, gain: [0.34, 0.2] }, { ...ground, gain: 0.3 }, stars] },
];

export const twilight: Piece = {
  beatSeconds: 0.4,
  beatsPerBar: 6,
  echoBeats: 1.5,
  sections,
  repeatFrom: 0,
};
