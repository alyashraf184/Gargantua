import type { Part, Piece, Section } from '../score';

/**
 * The flight to Gargantua. Three of the planets say goodbye, one after the other:
 * first the kalimba, then the glass bells, then the cello. The deepest note never
 * moves, because where we are going, everything comes together in one point.
 */

const DEEP = 'D2: A2 D3 A3 E4 | D2: Bb2 F3 A3 D4 | D2: G2 D3 Bb3 E4 | D2: A2 D3 A3 D4';
const LIGHT = 'D2: A3 D4 F#4 | D2: F3 Bb3 D4 | D2: G3 Bb3 E4 | D2: A3 D4 E4';
const NOTHING = 'D2: D3 A3 D4 | D2: D3 A3 E4 | D2: D3 A3 D4 | D2: D3 G3 D4';

const ground: Part = { play: 'bass', on: 'basses', gain: 0.8 };
const voices: Part = { play: 'chords', on: 'choir', gain: 0.4, tone: 1700 };
const glow: Part = { play: 'chords', on: 'halo', gain: 0.22 };
const stars: Part = { play: 'sparkle', on: 'bells', perBar: 1.2, shift: 24, gain: 0.12 };

const sections: readonly Section[] = [
  { harmony: DEEP, parts: [ground, { ...voices, gain: [0.2, 0.46] }, glow, stars] },
  {
    harmony: LIGHT,
    parts: [
      ground,
      voices,
      glow,
      { play: 'tune', on: 'kalimba', notes: 'A4:3 D5:.5 E5:.5 | F5:4 | E5:3 D5:.5 E5:.5 | A4:4', gain: 0.95 },
      stars,
    ],
  },
  {
    harmony: DEEP,
    parts: [
      ground,
      voices,
      glow,
      { play: 'tune', on: 'bells', notes: 'A5:3 G5:.5 E5:.5 | F5:4 | E5:3 D5:.5 Bb4:.5 | A4:4', gain: 0.85 },
    ],
  },
  {
    harmony: LIGHT,
    parts: [
      ground,
      voices,
      glow,
      { play: 'solo', on: 'cello', notes: 'A3:3 D4:.5 E4:.5 | F4:4 | G4:3 E4:.5 Bb3:.5 | A3:4', gain: 0.6 },
    ],
  },
  {
    harmony: NOTHING,
    parts: [ground, { ...voices, gain: 0.44, tone: 1100 }, glow],
  },
];

export const approach: Piece = {
  beatSeconds: 60 / 52,
  beatsPerBar: 4,
  echoBeats: 0.75,
  sections,
  repeatFrom: 4,
};
