import type { Random } from '../workshop/sample';
import type { Instrument } from '../workshop/craft';
import { countBars, readHarmony, readTune, type Chord } from './notation';

/** One instrument alone, played live so it can slide from note to note. */
export type Soloist = 'voice' | 'cello';

interface PartBasics {
  /** 1 is a normal loudness. Two numbers mean: grow from the first to the second. */
  gain: number | readonly [number, number];
  /** How bright it sounds: everything above this pitch is muffled. Two: open up. */
  tone?: number | readonly [number, number];
  /** Every 12 is one octave higher. */
  shift?: number;
  /**
   * The share of discoveries that brings this part in. 0.4 means: from two of
   * five scans on. That is how every discovery adds a voice to the music.
   */
  from?: number;
}

/** What one player does during a section. */
export type Part = PartBasics &
  (
    | { play: 'chords'; on: Instrument }
    | { play: 'bass'; on: Instrument }
    | {
        play: 'pattern';
        on: Instrument;
        /** Notes per bar. */
        steps: number;
        /** Which notes of the chord, one after the other. null is a rest. */
        order: readonly (number | null)[];
      }
    | { play: 'tune'; on: Instrument; notes: string }
    | { play: 'solo'; on: Soloist; notes: string }
    /** High notes of the chord, at random moments. */
    | { play: 'sparkle'; on: Instrument; perBar: number }
    /** A soft, deep drum on these beats of every bar. */
    | { play: 'drum'; beats: readonly number[] }
    /** A wave of air that rises at the end of the section and breaks on the next. */
    | { play: 'surge'; beats: number }
  );

export interface Section {
  harmony: string;
  parts: readonly Part[];
}

export interface Piece {
  beatSeconds: number;
  beatsPerBar: number;
  /** The echo comes back after this many beats, so it plays along with the rhythm. */
  echoBeats: number;
  sections: readonly Section[];
  /** After the last section it continues with this one. */
  repeatFrom: number;
}

/** One note, ready to be played. Beats are counted from the start of the section. */
export interface PlannedNote {
  key: number;
  beat: number;
  beats: number;
  /** 0 to about 1, inside its part. */
  force: number;
}

/** Drums and waves have no real pitch, but every note needs a key. */
const DRUM_KEY = 33;
const SURGE_KEY = 100;

export const beatsOf = ({ harmony }: Section, { beatsPerBar }: Piece): number =>
  countBars(harmony) * beatsPerBar;

/** Turns what is written about a part into a list of single notes. */
export function planPart(
  part: Part,
  section: Section,
  piece: Piece,
  random: Random = Math.random,
): PlannedNote[] {
  const { beatsPerBar } = piece;
  const chords = readHarmony(section.harmony, beatsPerBar);
  const shift = part.shift ?? 0;
  const higher = (notes: PlannedNote[]): PlannedNote[] =>
    notes.map((note) => ({ ...note, key: note.key + shift }));

  switch (part.play) {
    case 'chords':
      return higher(tieTogether(chords.map(({ keys, ...time }) => ({ ...time, keys }))));
    case 'bass':
      return higher(tieTogether(chords.map(({ bass, ...time }) => ({ ...time, keys: [bass] }))));
    case 'pattern':
      return higher(planPattern(chords, part.order, beatsPerBar / part.steps, random));
    case 'tune':
    case 'solo':
      return higher(readTune(part.notes, beatsPerBar).map((note) => ({ ...note, force: 1 })));
    case 'sparkle':
      return higher(planSparkle(chords, part.perBar / beatsPerBar, random));
    case 'drum':
      return planDrum(countBars(section.harmony), part.beats, beatsPerBar);
    case 'surge': {
      const beat = beatsOf(section, piece) - part.beats;
      return [{ key: SURGE_KEY, beat, beats: part.beats, force: 1 }];
    }
  }
}

/** Every key a part could ever need, so the workshop can prepare them. */
export function keysOf(part: Part, section: Section, piece: Piece): number[] {
  if (part.play !== 'sparkle') return planPart(part, section, piece).map(({ key }) => key);
  return readHarmony(section.harmony, piece.beatsPerBar).flatMap((chord) =>
    Array.from({ length: chord.keys.length * 2 }, (_, i) => noteOfChord(chord, i) + (part.shift ?? 0)),
  );
}

/**
 * When two chords share a note, that note is held instead of played again. Real
 * choirs do the same, and it is why chords seem to melt into each other.
 */
function tieTogether(
  chords: readonly { beat: number; beats: number; keys: readonly number[] }[],
): PlannedNote[] {
  const notes: PlannedNote[] = [];
  let ringing = new Map<number, PlannedNote>();
  for (const { beat, beats, keys } of chords) {
    const next = new Map<number, PlannedNote>();
    for (const key of keys) {
      const tied = ringing.get(key);
      if (tied) {
        tied.beats += beats;
        next.set(key, tied);
        continue;
      }
      const note = { key, beat, beats, force: 1 };
      notes.push(note);
      next.set(key, note);
    }
    ringing = next;
  }
  return notes;
}

/** Picks a note of the chord by number. After the highest one it goes on an octave up. */
function noteOfChord({ keys }: Chord, index: number): number {
  return keys[index % keys.length] + 12 * Math.floor(index / keys.length);
}

function chordAt(chords: readonly Chord[], beat: number): Chord {
  return chords.filter((chord) => chord.beat <= beat + 0.001).at(-1) ?? chords[0];
}

function planPattern(
  chords: readonly Chord[],
  order: readonly (number | null)[],
  stepBeats: number,
  random: Random,
): PlannedNote[] {
  const last = chords[chords.length - 1];
  const steps = Math.round((last.beat + last.beats) / stepBeats);
  const notes: PlannedNote[] = [];
  for (let step = 0; step < steps; step++) {
    const index = order[step % order.length];
    if (index === null) continue;
    const beat = step * stepBeats;
    // Nobody plucks every note equally hard. The first of each round leads.
    const accent = step % order.length === 0 ? 1 : 0.72;
    notes.push({
      key: noteOfChord(chordAt(chords, beat), index),
      beat,
      beats: stepBeats,
      force: accent * (0.85 + 0.3 * random()),
    });
  }
  return notes;
}

function planSparkle(chords: readonly Chord[], perBeat: number, random: Random): PlannedNote[] {
  const notes: PlannedNote[] = [];
  for (const chord of chords) {
    for (let beat = 0; beat < chord.beats; beat += 0.5) {
      if (random() > perBeat / 2) continue;
      const key = noteOfChord(chord, Math.floor(random() * chord.keys.length * 2));
      notes.push({ key, beat: chord.beat + beat, beats: 0.5, force: 0.45 + 0.55 * random() });
    }
  }
  return notes;
}

function planDrum(bars: number, beats: readonly number[], beatsPerBar: number): PlannedNote[] {
  return Array.from({ length: bars }, (_, bar) =>
    beats.map((beat, i) => ({
      key: DRUM_KEY,
      beat: bar * beatsPerBar + beat,
      beats: 1,
      force: i === 0 ? 1 : 0.6,
    })),
  ).flat();
}
