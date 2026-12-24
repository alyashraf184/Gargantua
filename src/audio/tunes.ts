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
};

/**
 * The background music on the lava world is in a darker key than everywhere
 * else. The tunes have to follow it, or the two would rub against each other.
 */
export const TUNES: Readonly<Record<Ground, Tunes>> = { twilight: BRIGHT, ice: BRIGHT, lava: DARK };
