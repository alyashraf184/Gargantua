import type { Ground } from './gameAudio';
import type { Note } from './noteMath';

/** The little melodies of the game. */
interface Tunes {
  /** Upward runs for a finished scan. All of them end high and at rest. */
  readonly scanRuns: readonly (readonly Note[])[];
  /** A warm chord under every scan run. */
  readonly scanChord: readonly Note[];
  /** For a finished planet: notes with their start times in seconds. */
  readonly planetTune: readonly (readonly [note: Note, seconds: number])[];
  /** Two chords under the planet tune. The second one is where it comes home. */
  readonly planetChords: readonly [readonly Note[], readonly Note[]];
  /** Three falling notes that carry you back to the ship. */
  readonly wayBack: readonly Note[];
  /** Four quick notes for one more step of a mission. */
  readonly step: readonly (readonly [note: Note, seconds: number])[];
  /** The victory at the end of a mission, and the two chords below it. */
  readonly victory: readonly (readonly [note: Note, seconds: number])[];
  readonly victoryChords: readonly [readonly Note[], readonly Note[]];
}

const BRIGHT: Tunes = {
  scanRuns: [
    ['D5', 'F#5', 'A5', 'D6'],
    ['A4', 'D5', 'E5', 'A5'],
    ['E5', 'F#5', 'B5', 'D6'],
    ['D5', 'A5', 'B5', 'F#6'],
  ],
  scanChord: ['D3', 'A3', 'F#4'],
  planetTune: [
    ['D4', 0],
    ['F#4', 0.3],
    ['A4', 0.6],
    ['B4', 0.9],
    ['A4', 1.5],
    ['D5', 2.1],
  ],
  planetChords: [
    ['G2', 'D3', 'B3', 'F#4'],
    ['D3', 'A3', 'D4', 'F#4'],
  ],
  wayBack: ['A4', 'F#4', 'D4'],
  step: [
    ['D4', 0],
    ['A4', 0.12],
    ['D5', 0.24],
    ['F#5', 0.4],
  ],
  victory: [
    ['D5', 0],
    ['F#5', 0.16],
    ['A5', 0.32],
    ['D6', 0.54],
    ['C#6', 0.86],
    ['D6', 1.02],
  ],
  victoryChords: [
    ['G3', 'B3', 'D4'],
    ['D3', 'A3', 'D4', 'F#4'],
  ],
};

const DARK: Tunes = {
  scanRuns: [
    ['D5', 'F5', 'A5', 'D6'],
    ['A4', 'D5', 'F5', 'A5'],
    ['F5', 'G5', 'C6', 'D6'],
    ['D5', 'A5', 'C6', 'F6'],
  ],
  scanChord: ['D3', 'A3', 'F4'],
  planetTune: [
    ['D4', 0],
    ['F4', 0.3],
    ['A4', 0.6],
    ['C5', 0.9],
    ['A4', 1.5],
    ['D5', 2.1],
  ],
  planetChords: [
    ['Bb2', 'F3', 'D4', 'A4'],
    ['D3', 'A3', 'D4', 'A4'],
  ],
  wayBack: ['A4', 'F4', 'D4'],
  step: [
    ['D4', 0],
    ['A4', 0.12],
    ['D5', 0.24],
    ['F5', 0.4],
  ],
  victory: [
    ['D5', 0],
    ['F5', 0.16],
    ['A5', 0.32],
    ['D6', 0.54],
    ['C6', 0.86],
    ['D6', 1.02],
  ],
  victoryChords: [
    ['Bb3', 'D4', 'F4'],
    ['D3', 'A3', 'D4', 'F4'],
  ],
};

/**
 * The background music on some worlds is in a darker key than everywhere else.
 * The tunes have to follow it, or the two would rub against each other.
 */
export const TUNES: Readonly<Record<Ground, Tunes>> = {
  twilight: BRIGHT,
  ice: BRIGHT,
  lava: DARK,
  storm: BRIGHT,
  deep: DARK,
  bare: DARK,
  floes: BRIGHT,
  ash: DARK,
  blue: BRIGHT,
};
