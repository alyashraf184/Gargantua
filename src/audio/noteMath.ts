/** Small calculations about pitch, loudness and chance. No sound is made here. */

type Letter = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';
type Octave = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/** A note name such as "D4" or "F#5". A typo is an error in the editor. */
export type Note = `${Letter}${'' | '#' | 'b'}${Octave}`;

/** Gives numbers from 0 up to 1, like Math.random. Tests pass in a fake one. */
type Random = () => number;

/** How many piano keys each letter is above C. */
const KEYS_ABOVE_C: Readonly<Record<string, number>> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

/** Key number of A4. Musicians all over the world count the keys like this. */
const A4 = 69;

/** The number of a piano key. The next key to the right is always one more. */
export function keyOf(note: Note): number {
  const sharp = note.includes('#') ? 1 : 0;
  const flat = note.includes('b') ? 1 : 0;
  const octave = Number(note.at(-1));
  return KEYS_ABOVE_C[note[0]] + sharp - flat + (octave + 1) * 12;
}

/**
 * How many times per second the air has to shake to make this note.
 *
 * A4 is 440 times. Twelve piano keys further up it is exactly twice as many,
 * and each key in between multiplies by the same small amount.
 */
export function frequencyOfKey(key: number): number {
  return 440 * 2 ** ((key - A4) / 12);
}

export function frequencyOf(note: Note): number {
  return frequencyOfKey(keyOf(note));
}

/** Shift a pitch a little. 100 cents is the distance to the next piano key. */
export function shiftByCents(frequency: number, cents: number): number {
  return frequency * 2 ** (cents / 1200);
}

/** Keep a level between 0 and 1, even if something strange comes in. */
export function toUnit(value: number): number {
  return value > 0 ? Math.min(1, value) : 0;
}

/**
 * Turn a volume slider into real loudness. Ears notice changes in quiet sounds
 * far more than in loud ones, so a plain slider would feel jumpy at the bottom.
 */
export function volumeToGain(volume: number): number {
  return toUnit(volume) ** 2;
}

export function between(low: number, high: number, random: Random = Math.random): number {
  return low + (high - low) * random();
}

export function pick<T>(items: readonly T[], random: Random = Math.random): T {
  return items[Math.min(items.length - 1, Math.floor(random() * items.length))];
}

/** Pick anything except the one we had last, so nothing plays twice in a row. */
export function pickOther<T>(items: readonly T[], last: T | null, random: Random = Math.random): T {
  const others = items.filter((item) => item !== last);
  return pick(others.length > 0 ? others : items, random);
}
