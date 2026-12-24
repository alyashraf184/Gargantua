import { keyOf, type Note } from '../noteMath';

/**
 * Our own way to write music as text, so a whole piece fits on one screen.
 *
 * A bar is one round of counting ("one, two, three, four"). Bars are separated
 * by "|". Harmony is written as "bass: other notes", and a comma splits a bar
 * into equal parts:
 *
 *   D2: F#3 A3 D4 | A1: A3 D4 E4, A1: A3 C#4 E4
 *
 * A tune is written as "note:beats". A "-" is a rest:
 *
 *   A4:3 D5:.5 E5:.5 | C#5:3 -:1
 */

/** A chord, and when it sounds. Beats are counted from the start of the section. */
export interface Chord {
  beat: number;
  beats: number;
  bass: number;
  /** Piano key numbers, from low to high. */
  keys: readonly number[];
}

export interface TuneNote {
  key: number;
  beat: number;
  beats: number;
}

const splitBars = (text: string): string[] => text.split('|').map((bar) => bar.trim());

const isNote = (text: string): text is Note => /^[A-G][#b]?[1-7]$/.test(text);

function readKey(text: string): number {
  if (!isNote(text)) throw new Error(`"${text}" is not a note.`);
  return keyOf(text);
}

export function readHarmony(text: string, beatsPerBar: number): Chord[] {
  return splitBars(text).flatMap((bar, barIndex) => {
    const parts = bar.split(',');
    const beats = beatsPerBar / parts.length;
    return parts.map((part, i) => {
      const [bass, notes] = part.split(':');
      return {
        beat: barIndex * beatsPerBar + i * beats,
        beats,
        bass: readKey(bass.trim()),
        keys: notes.trim().split(/\s+/).map(readKey),
      };
    });
  });
}

export function readTune(text: string, beatsPerBar: number): TuneNote[] {
  return splitBars(text).flatMap((bar, barIndex) => {
    let beat = barIndex * beatsPerBar;
    const notes: TuneNote[] = [];
    for (const word of bar.split(/\s+/)) {
      const [name, length] = word.split(':');
      const beats = Number(length);
      if (!(beats > 0)) throw new Error(`"${word}" has no length.`);
      if (name !== '-') notes.push({ key: readKey(name), beat, beats });
      beat += beats;
    }
    const counted = beat - barIndex * beatsPerBar;
    if (Math.abs(counted - beatsPerBar) > 0.001) {
      throw new Error(`The bar "${bar}" has ${counted} beats instead of ${beatsPerBar}.`);
    }
    return notes;
  });
}

export function countBars(harmony: string): number {
  return splitBars(harmony).length;
}
