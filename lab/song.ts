import { ANSWER, ANSWER_TUNE } from '../src/audio/music/pieces/theme';
import type { Part, Piece, Section } from '../src/audio/music/score';

/**
 * One song, twice. Both versions have the same chords, the same tune and the same clock, so they
 * can play at the same time, and a flip only decides which of them you hear.
 *   The dream: a harp that runs, a flute, warm strings.
 *   The truth: a heart that beats, a low piano, and the same tune on a lonely cello.
 */

const RUN = [
  'D2: F#3 A3 D4 E4 | C#2: E3 A3 C#4 E4 | B1: F#3 A3 B3 D4 | G2: F#3 A3 B3 D4',
  'D2: F#3 A3 D4 E4 | C#2: E3 A3 C#4 E4 | B1: F#3 A3 B3 D4 | G2: A3 B3 D4 E4, A1: A3 C#4 E4',
].join(' | ');
const RUN_TUNE = [
  'F#5:1.5 E5:.5 D5:1 A4:1 | E5:2 C#5:1.5 -:.5 | D5:1.5 E5:.5 F#5:1 A5:1 | B5:1.5 A5:.5 F#5:1.5 -:.5',
  'F#5:1.5 E5:.5 D5:1 A4:1 | E5:1.5 A5:.5 C#5:1.5 -:.5 | D5:1 F#5:1 B5:1.5 A5:.5 | G5:1 F#5:1 E5:1.5 -:.5',
].join(' | ');

/** The ground falls away for a moment. */
const FALL = [
  'G2: Bb3 D4 F4 A4 | Bb1: F3 A3 D4 F4 | F2: A3 C4 E4 G4 | C2: G3 C4 D4 E4',
  'G2: Bb3 D4 F4 A4 | Bb1: F3 A3 D4 F4 | E2: G3 B3 D4 E4 | A1: G3 D4 E4, A1: G3 C#4 E4',
].join(' | ');
const FALL_TUNE = [
  'D5:3 C5:.5 D5:.5 | F5:3.5 -:.5 | E5:3 D5:.5 C5:.5 | G5:3.5 -:.5',
  'A5:3 G5:.5 F5:.5 | D5:2 F5:1.5 -:.5 | E5:2 G5:2 | E5:2 C#5:1.5 -:.5',
].join(' | ');

/** The lowest note of every chord, again and again. */
const pulse = (harmony: string): string =>
  harmony
    .split('|')
    .map((bar) => {
      const chords = bar.split(',');
      return chords.map((chord) => `${chord.split(':')[0].trim()}:.5 `.repeat(8 / chords.length)).join('').trim();
    })
    .join(' | ');

const RACING = [0, 1, 2, 4, 3, 2, 1, 2, 3, 5, 4, 3, 2, 3, 1, 2];
const SKIPPING = [null, 4, null, 5, null, 4, null, 6];
const WORRIED = [0, 0, 2, 0, 1, 0, 2, 0, 0, 3, 0, 2, 0, 1, 0, 2];
const SIGNALS = [null, null, 5, null, null, 6, null, null];

const dreaming = (harmony: string, ...tune: Part[]): Section => ({
  harmony,
  parts: [
    { play: 'bass', on: 'basses', gain: 0.5 },
    { play: 'pattern', on: 'harp', steps: 16, order: RACING, gain: 0.42 },
    { play: 'pattern', on: 'kalimba', steps: 8, order: SKIPPING, gain: 0.42 },
    { play: 'chords', on: 'strings', voicing: 'wide', gain: 0.3, tone: 2200 },
    { play: 'chords', on: 'halo', voicing: 'high', gain: 0.2 },
    { play: 'drum', beats: [0, 2.5], gain: 0.22 },
    { play: 'chords', on: 'choir', gain: 0.24, tone: 3000, from: 0.4 },
    { play: 'sparkle', on: 'bells', perBar: 2.5, shift: 24, gain: 0.13 },
    ...tune,
  ],
});

const knowing = (harmony: string, ...tune: Part[]): Section => ({
  harmony,
  parts: [
    { play: 'bass', on: 'basses', gain: 0.55 },
    { play: 'tune', on: 'piano', notes: pulse(harmony), gain: 0.8 },
    { play: 'pattern', on: 'piano', steps: 16, order: WORRIED, gain: 0.3 },
    { play: 'pattern', on: 'bells', steps: 8, order: SIGNALS, shift: 12, gain: 0.13 },
    { play: 'drum', beats: [0, 1, 2, 3], gain: 0.55 },
    { play: 'drum', beats: [0.75, 2.75], gain: 0.34, from: 0.4 },
    { play: 'pattern', on: 'harp', steps: 16, order: [0, 0, 1, 0], shift: -12, gain: 0.34, from: 0.2 },
    ...tune,
  ],
});

/** The same for both versions, or they would drift apart. */
const TOGETHER = { beatSeconds: 60 / 126, beatsPerBar: 4, echoBeats: 0.75, repeatFrom: 0, breath: 0 } as const;

const answerOnStrings: Part[] = [
  { play: 'tune', on: 'strings', notes: ANSWER_TUNE, gain: 0.8, tone: 4600 },
  { play: 'tune', on: 'strings', notes: ANSWER_TUNE, shift: 12, gain: 0.32, tone: 6000, from: 0.4 },
];
const answerOnHorns: Part[] = [
  { play: 'tune', on: 'horns', notes: ANSWER_TUNE, shift: -12, gain: 0.8 },
  { play: 'tune', on: 'piano', notes: ANSWER_TUNE, gain: 0.5, from: 0.2 },
];

export const DREAM_SONG: Piece = {
  ...TOGETHER,
  sections: [
    dreaming(RUN, { play: 'solo', on: 'flute', notes: RUN_TUNE, gain: 0.5 }),
    dreaming(ANSWER, ...answerOnStrings),
    dreaming(FALL, { play: 'solo', on: 'voice', notes: FALL_TUNE, gain: 0.42 }),
    dreaming(ANSWER, ...answerOnStrings),
  ],
};

export const TRUE_SONG: Piece = {
  ...TOGETHER,
  sections: [
    knowing(RUN, { play: 'solo', on: 'cello', notes: RUN_TUNE, shift: -12, gain: 0.5 }),
    knowing(ANSWER, ...answerOnHorns),
    knowing(FALL, { play: 'solo', on: 'cello', notes: FALL_TUNE, shift: -12, gain: 0.5 }),
    knowing(ANSWER, ...answerOnHorns),
  ],
};
