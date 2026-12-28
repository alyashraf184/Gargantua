import type { Part, Piece, Section } from '../score';

/**
 * The main theme of Gargantua. It plays on the title and on the star map, and
 * its full orchestra comes back at the very end.
 *
 * The idea behind the tune is a small rhythm: long, short, short, long. It
 * reaches up and falls back, like someone looking at the sky. Every planet has
 * its own music, but this rhythm is hidden in all of them.
 */

/** Two chords that rock like slow breathing. The second one borrows a sad note. */
export const BREATHING = 'D2: F#3 A3 D4 E4 | D2: G3 Bb3 D4 E4';

/** The question. */
const VERSE = [
  'D2: F#3 A3 D4 E4 | C#2: F#3 A3 C#4 E4 | B1: F#3 A3 B3 D4 | G2: F#3 A3 B3 D4',
  'F#2: A3 D4 F#4 | E2: G3 B3 D4 F#4 | G2: G3 Bb3 D4 E4 | A1: A3 D4 E4, A1: A3 C#4 E4',
].join(' | ');
const VERSE_TUNE = [
  'A4:3 D5:.5 E5:.5 | C#5:4 | B4:3 D5:.5 E5:.5 | F#5:2 D5:2',
  'A5:3 G5:.5 F#5:.5 | F#5:2 E5:1 B4:1 | E5:2 D5:2 | D5:2 C#5:2',
].join(' | ');

/** The second time, somebody sings it who has to breathe. */
const VERSE_SUNG = [
  '-:1 A4:2 D5:.5 E5:.5 | C#5:3 -:.5 A4:.5 | B4:2.5 D5:.5 E5:.5 F#5:.5 | F#5:1.5 D5:2 -:.5',
  'A5:2.5 G5:.5 F#5:.5 E5:.5 | F#5:2 E5:.5 B4:1 -:.5 | E5:1.5 D5:2 -:.5 | D5:2 C#5:1.5 -:.5',
].join(' | ');
/** A cello below the piano that says yes to every sentence. */
const VERSE_BELOW = [
  'D3:4 | -:1 C#3:1 E3:2 | D3:3 F#3:1 | B3:2 A3:2',
  '-:1 A3:1 F#3:2 | E3:2 B3:2 | Bb3:3 G3:1 | A3:4',
].join(' | ');

/** The answer. Two chords from far away make the way home feel enormous. */
export const ANSWER = [
  'D2: F#3 A3 D4 E4 | C#2: F#3 A3 C#4 E4 | B1: F#3 A3 B3 D4 | G2: F#3 A3 B3 D4',
  'Bb1: F3 A3 D4 F4 | C2: G3 C4 D4 E4 | D2: F#3 A3 D4 E4 | D2: F#3 A3 D4 F#4',
].join(' | ');
export const ANSWER_TUNE = [
  'A4:3 D5:.5 E5:.5 | C#5:3 E5:1 | F#5:3 E5:.5 D5:.5 | B4:2 D5:1 F#5:1',
  'A5:3 G5:.5 F5:.5 | E5:1 D5:.5 E5:.5 G5:2 | F#5:4 | -:4',
].join(' | ');

const ANSWER_SUNG = [
  'A4:3 D5:.5 E5:.5 | C#5:2.5 -:.5 E5:1 | F#5:3 E5:.5 D5:.5 | B4:2 D5:1 F#5:.5 -:.5',
  'A5:3 G5:.5 F5:.5 | E5:1 D5:.5 E5:.5 G5:1.5 -:.5 | F#5:4 | -:4',
].join(' | ');
/** When everybody plays, one voice floats high above all of them. */
export const ABOVE = [
  'F#5:4 | E5:3 A5:1 | D6:3 C#6:.5 D6:.5 | B5:2 F#5:2',
  'D6:3 C6:.5 Bb5:.5 | C6:2 G5:1 E5:1 | D6:4 | A5:3 -:1',
].join(' | ');

/** The bass walks down eight steps while the tune climbs to its highest note. */
const BRIDGE = 'B1: F#3 B3 D4 F#4 | A1: F#3 A3 C#4 F#4 | G2: G3 B3 D4 F#4 | F#2: A3 D4 F#4';
const BRIDGE_TUNE = 'D5:1 F#5:1 C#6:2 | A5:3 E5:1 | B5:2 A5:1 F#5:1 | A5:3 D5:1';
const RISE = 'E2: G3 B3 E4 G4 | D2: F#3 B3 D4 F#4 | C2: G3 B3 D4 E4 | A1: G3 D4 E4 A4, A1: G3 C#4 E4 A4';
/** It ends with a held breath, and then everything arrives at once. */
const RISE_TUNE = 'G5:2 F#5:1 E5:1 | F#5:3 B4:1 | E5:2 G5:1 B5:1 | D6:2 C#6:1 -:1';

/** Three, three, two: this lilt keeps it floating instead of marching. */
const RIPPLE = [0, 2, 4, 1, 3, 5, 4, 2];
/** Up the strings and down again, like a hand running over a harp. */
const WAVE = [0, 1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2, 1];
/** Five notes against a bar of eight, so the two patterns never line up twice. */
const DRIFTING = [4, null, 2, null, 5];

const ripple: Part = { play: 'pattern', on: 'harp', steps: 8, order: RIPPLE, gain: 0.34 };
const ground: Part = { play: 'bass', on: 'basses', gain: 0.62 };
const glow: Part = { play: 'chords', on: 'halo', voicing: 'high', gain: 0.2 };
const stars: Part = { play: 'sparkle', on: 'bells', perBar: 1.3, shift: 24, gain: 0.13 };

const verse = (...singers: Part[]): Section => ({
  harmony: VERSE,
  parts: [
    ground,
    glow,
    ripple,
    ...singers,
    { play: 'chords', on: 'strings', voicing: 'wide', gain: [0.1, 0.28], tone: [700, 1500] },
    stars,
  ],
});

const answer = (singer: Part): Section => ({
  harmony: ANSWER,
  parts: [
    ground,
    glow,
    ripple,
    singer,
    { play: 'pattern', on: 'piano', steps: 8, order: DRIFTING, shift: 12, gain: 0.16 },
    { play: 'chords', on: 'strings', voicing: 'wide', gain: [0.3, 0.46], tone: [1300, 2400] },
    { play: 'chords', on: 'choir', gain: [0.05, 0.26], tone: 2400 },
    stars,
  ],
});

/** From here on everything grows. */
const growing = (
  harmony: string,
  notes: string,
  [from, to]: readonly [number, number],
  surge: number,
  slowing = 0,
): Section => ({
  harmony,
  slowing,
  parts: [
    { ...ground, gain: [0.62, 0.74] },
    { play: 'pattern', on: 'harp', steps: 16, order: WAVE, gain: [0.22, 0.32] },
    { play: 'tune', on: 'strings', notes, gain: [from, to], tone: [2200, 4600] },
    { play: 'tune', on: 'strings', notes, shift: -12, gain: [from * 0.5, to * 0.7], tone: 2200 },
    { play: 'chords', on: 'choir', gain: [from * 0.7, to * 0.8], tone: [1800, 3600] },
    { play: 'chords', on: 'strings', gain: [from * 0.6, to * 0.7], tone: [1200, 2600] },
    { play: 'chords', on: 'horns', gain: [from * 0.1, to * 0.55] },
    { play: 'drum', beats: [0], gain: [0.12, 0.42] },
    { play: 'surge', beats: 8, gain: surge },
    stars,
  ],
});

/** Everybody, all at once. */
const everything: Section = {
  harmony: ANSWER,
  arrives: true,
  parts: [
    { ...ground, gain: 0.8 },
    { play: 'pattern', on: 'harp', steps: 16, order: WAVE, gain: 0.3 },
    { play: 'pattern', on: 'piano', steps: 8, order: RIPPLE, gain: 0.26 },
    { play: 'solo', on: 'voice', notes: ABOVE, gain: 0.5 },
    { play: 'tune', on: 'strings', notes: ANSWER_TUNE, gain: 0.52, tone: 5000 },
    { play: 'tune', on: 'strings', notes: ANSWER_TUNE, shift: 12, gain: 0.3, tone: 6500 },
    { play: 'tune', on: 'strings', notes: ANSWER_TUNE, shift: -12, gain: 0.42, tone: 2600 },
    { play: 'tune', on: 'horns', notes: ANSWER_TUNE, shift: -12, gain: 0.5 },
    { play: 'chords', on: 'choir', gain: 0.56, tone: 4200 },
    { play: 'chords', on: 'strings', gain: 0.42, tone: 2600 },
    { play: 'chords', on: 'strings', shift: 12, gain: 0.16, tone: 3600 },
    { play: 'drum', beats: [0, 2.5], gain: 0.46 },
    { ...stars, perBar: 4, gain: 0.16 },
  ],
};

const afterglow: Section = {
  harmony: `${BREATHING} | ${BREATHING}`,
  parts: [
    { ...ground, gain: [0.7, 0.5] },
    glow,
    ripple,
    { play: 'chords', on: 'choir', gain: [0.34, 0.05], tone: [3000, 1000] },
    { play: 'chords', on: 'strings', gain: [0.3, 0.12], tone: [2200, 800] },
    {
      play: 'tune',
      on: 'piano',
      notes: '-:4 | A4:3 D5:.5 E5:.5 | F#5:4 | -:4',
      gain: 0.9,
    },
    { ...stars, perBar: 2.5 },
  ],
};

const awakening: Section = {
  harmony: BREATHING,
  parts: [
    { ...ground, gain: [0.35, 0.62] },
    { ...glow, gain: [0.34, 0.2] },
    ripple,
    { play: 'chords', on: 'choir', gain: [0.08, 0.2], tone: 1600 },
    { ...stars, perBar: 3 },
  ],
};

const piano: Part = { play: 'tune', on: 'piano', notes: VERSE_TUNE, gain: 1.15 };
const below: Part = { play: 'solo', on: 'cello', notes: VERSE_BELOW, gain: 0.3 };
const cello: Part = { play: 'solo', on: 'cello', notes: VERSE_SUNG, shift: -12, gain: 0.54 };
const voice: Part = { play: 'solo', on: 'voice', notes: ANSWER_SUNG, gain: 0.46 };
const bells: Part = { play: 'tune', on: 'bells', notes: ANSWER_TUNE, shift: 12, gain: 0.62 };

const sections: readonly Section[] = [
  awakening,
  verse(piano, below),
  answer(voice),
  growing(BRIDGE, BRIDGE_TUNE, [0.32, 0.46], 0.04),
  growing(RISE, RISE_TUNE, [0.42, 0.64], 0.12, 0.14),
  everything,
  afterglow,
  verse(cello),
  answer(bells),
  growing(RISE, RISE_TUNE, [0.34, 0.64], 0.12, 0.14),
  everything,
  afterglow,
];

export const theme: Piece = {
  beatSeconds: 60 / 66,
  beatsPerBar: 4,
  echoBeats: 0.75,
  sections,
  repeatFrom: 1,
};

/** The last section that only grows. The end of the game starts here. */
export const THEME_FINALE = 9;
