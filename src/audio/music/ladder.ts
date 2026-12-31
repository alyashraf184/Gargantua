import { keyOf, type Note } from '../noteMath';
import type { Cue } from './replies';

/** For somebody who plays without music. These notes fit together, whatever comes next. */
const PLAIN: readonly Note[] = ['D5', 'E5', 'G5', 'A5', 'B5', 'D6', 'E6', 'G6'];
export const PLAIN_LADDER: readonly number[] = PLAIN.map(keyOf);

const LOWEST = PLAIN_LADDER[0];
const HIGHEST = PLAIN_LADDER[PLAIN_LADDER.length - 1];
/** This close to the end of a chord, the ear already belongs to the next one. */
const ALMOST_OVER = 0.3;
/** With fewer steps, a row of shards would not sound like climbing. */
const FEWEST_STEPS = 5;

/**
 * The notes that a shard, a gate or a bounce may use right now, from low to high.
 * First come all notes of the chord that sounds. The plain ladder fills the gaps,
 * but only where nothing rubs: against this chord, the next one, or another step.
 */
export function ladderIn({ chord, next, untilNext }: Pick<Cue, 'chord' | 'next' | 'untilNext'>): number[] {
  const now = untilNext < ALMOST_OVER ? next : chord;
  const sounding = [now.bass, ...now.keys];
  const coming = [next.bass, ...next.keys];
  const steps: number[] = [];
  const addNextTo = (others: readonly number[], keys: readonly number[]): void => {
    for (const key of keys) {
      // Only a half step above another note hurts. See lastingNote in replies.ts.
      const rubs = others.some((other) => (key - other + 120) % 12 === 1);
      const isCrowded = steps.some((other) => Math.abs(key - other) < 2);
      if (!rubs && !isCrowded) steps.push(key);
    }
  };
  const all = Array.from({ length: HIGHEST - LOWEST + 1 }, (_, i) => LOWEST + i);
  const own = all.filter((key) => sounding.some((other) => (key - other) % 12 === 0));
  for (const keys of [own, PLAIN_LADDER]) addNextTo([...sounding, ...coming], keys);
  // Between two very different chords, what fits right now has to be good enough.
  if (steps.length < FEWEST_STEPS) addNextTo(sounding, own);
  if (steps.length < FEWEST_STEPS) addNextTo(sounding, PLAIN_LADDER);
  return steps.sort((a, b) => a - b);
}

/** @param strength how far up the ladder, from 0 to 1 @param above so many steps higher */
export function stepOf(ladder: readonly number[], strength: number, above = 0): number {
  const top = ladder.length - 1;
  return ladder[Math.min(top, Math.round(strength * (top - 1)) + above)];
}
