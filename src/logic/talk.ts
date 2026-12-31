/** How long words stay on the screen. Rules and pictures have to agree about it. */

/** A line stays longer if there is more to read. In seconds. */
const LINE = { base: 2.4, perLetter: 0.056 };
/** A short breath between two lines. */
export const BREATH = 0.5;
/** Letters per second. Fast enough that nobody has to wait for them. */
export const LETTERS = 34;
/** Two moments that are closer together than this feel like one. */
const NEARLY = 0.05;

export const lineSeconds = (text: string): number => LINE.base + text.length * LINE.perLetter;

/** How long somebody needs to say all of this. */
export const talkSeconds = (lines: readonly string[]): number =>
  lines.reduce((sum, line) => sum + lineSeconds(line) + BREATH, 0);

/** One line of a talk, and for how many seconds it has been on the screen. */
export interface Spoken {
  index: number;
  line: string;
  age: number;
}

/**
 * What somebody is saying at this moment. Undefined before the talk, in every breath, and after it.
 *
 * @param age seconds since the talk began
 */
export function spokenAt(lines: readonly string[], age: number): Spoken | undefined {
  let left = age;
  for (const [index, line] of lines.entries()) {
    if (left < 0) return undefined;
    if (left < lineSeconds(line)) return { index, line, age: left };
    left -= lineSeconds(line) + BREATH;
  }
  return undefined;
}

/**
 * Somebody is in a hurry. The first time, the line is written to its end at once. After that,
 * the next line comes.
 *
 * @param age seconds since the talk began. Below 0, it begins at once.
 * @param isAtOnce true if whole lines appear, and not letter by letter
 * @returns how many seconds to jump forward
 */
export function secondsToNext(lines: readonly string[], age: number, isAtOnce: boolean): number {
  if (age < -NEARLY) return -age;
  let start = 0;
  for (const line of lines) {
    const written = start + (isAtOnce ? 0 : line.length / LETTERS);
    const end = start + lineSeconds(line) + BREATH;
    if (age < written - NEARLY) return written - age;
    if (age < end - NEARLY) return end - age;
    start = end;
  }
  return 0;
}

/** True if a new word begins between these two numbers of letters. */
export function beginsWord(line: string, before: number, now: number): boolean {
  for (let i = before; i < now; i++) {
    if (line[i] !== ' ' && (i === 0 || line[i - 1] === ' ')) return true;
  }
  return false;
}
