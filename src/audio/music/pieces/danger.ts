import type { Part } from '../score';

interface Pulse {
  /** A heart that beats twice, and then waits a moment. */
  heart: readonly number[];
  /** Notes per bar of the low strings. */
  steps: number;
  order: readonly number[];
}

/**
 * For every kind of bar in our pieces. Bars of three and four have slow beats,
 * so the heart beats twice within each of them.
 */
const PULSE: Readonly<Record<3 | 4 | 6, Pulse>> = {
  3: { heart: [0, 0.35, 1, 1.35, 2, 2.35], steps: 12, order: [0, 0, 1, 0] },
  4: { heart: [0, 0.35, 1, 1.35, 2, 2.35, 3, 3.35], steps: 16, order: [0, 0, 1, 0, 0, 2, 1, 0] },
  6: { heart: [0, 1, 3, 4], steps: 12, order: [0, 0, 1, 0, 2, 1] },
};

/**
 * Joins in on every planet while something is after you: a quick heart, and low
 * strings that run on the spot. They only use notes of the chord that sounds
 * anyway, so they fit everywhere.
 */
export function dangerIn(beatsPerBar: 3 | 4 | 6): readonly Part[] {
  const { heart, steps, order } = PULSE[beatsPerBar];
  return [
    { play: 'drum', beats: heart, gain: 0.5, when: 'danger' },
    { play: 'pattern', on: 'harp', steps, order, shift: -12, gain: 0.42, when: 'danger' },
  ];
}
