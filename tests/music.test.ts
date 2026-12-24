import { describe, expect, it } from 'vitest';
import { PIECES } from '../src/audio/music/musicPlayer';
import { readHarmony, readTune } from '../src/audio/music/notation';
import { beatsOf, keysOf, planPart, type Part, type Piece, type Section } from '../src/audio/music/score';
import { renderEnsemble, ENSEMBLES } from '../src/audio/workshop/ensemble';
import { renderStruck, STRUCK } from '../src/audio/workshop/struck';
import { renderHall } from '../src/audio/workshop/hall';

/** Always the same "random" numbers, so a test never fails by bad luck. */
function fakeRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

const NAMES = ['theme', 'twilight', 'ice', 'lava', 'approach'];

/** Every part of every section of every piece. */
const allParts: { name: string; piece: Piece; section: Section; part: Part }[] = PIECES.flatMap(
  (piece, p) =>
    piece.sections.flatMap((section, s) =>
      section.parts.map((part) => {
        const name = `${NAMES[p]}, section ${s}, ${part.play} ${'on' in part ? part.on : ''}`;
        return { name, piece, section, part };
      }),
    ),
);

describe('music notation', () => {
  it('reads chords, and splits a bar at the comma', () => {
    expect(readHarmony('D2: F#3 A3 | A1: A3, G1: B3', 4)).toEqual([
      { beat: 0, beats: 4, bass: 38, keys: [54, 57] },
      { beat: 4, beats: 2, bass: 33, keys: [57] },
      { beat: 6, beats: 2, bass: 31, keys: [59] },
    ]);
  });

  it('reads a tune with rests', () => {
    expect(readTune('A4:3 -:1 | Bb4:4', 4)).toEqual([
      { key: 69, beat: 0, beats: 3 },
      { key: 70, beat: 4, beats: 4 },
    ]);
  });

  it('complains about typing mistakes', () => {
    expect(() => readTune('H4:4', 4)).toThrow('not a note');
    expect(() => readTune('A4:3', 4)).toThrow('3 beats instead of 4');
    expect(() => readTune('A4', 4)).toThrow('no length');
  });
});

describe('planning', () => {
  const piece: Piece = { beatSeconds: 1, beatsPerBar: 4, echoBeats: 1, sections: [], repeatFrom: 0 };
  const section: Section = { harmony: 'D2: A3 D4 | G2: B3 D4', parts: [] };

  it('holds a note that two chords share instead of playing it again', () => {
    const notes = planPart({ play: 'chords', on: 'strings', gain: 1 }, section, piece);
    expect(notes.map(({ key, beat, beats }) => [key, beat, beats])).toEqual([
      [57, 0, 4],
      [62, 0, 8],
      [59, 4, 4],
    ]);
  });

  it('continues a pattern an octave higher after the last note of the chord', () => {
    const part: Part = { play: 'pattern', on: 'harp', steps: 4, order: [0, 1, 2, null], gain: 1 };
    const keys = planPart(part, section, piece, fakeRandom(1)).map(({ key }) => key);
    expect(keys).toEqual([57, 62, 69, 59, 62, 71]);
  });
});

describe('the pieces', () => {
  it.each(allParts)('can be played: $name', ({ part, section, piece }) => {
    const notes = planPart(part, section, piece, fakeRandom(5));
    const prepared = new Set(keysOf(part, section, piece));
    for (const { key, beat, beats, force } of notes) {
      expect(beat).toBeGreaterThanOrEqual(0);
      expect(beat + beats).toBeLessThanOrEqual(beatsOf(section, piece) + 0.001);
      expect(force).toBeGreaterThan(0);
      // Every note must have been made in the workshop before the concert.
      if (part.play !== 'drum') expect(prepared).toContain(key);
    }
  });

  it.each(allParts.filter(({ part }) => 'notes' in part))(
    'has no tune that rubs against its chord: $name',
    ({ part, section, piece }) => {
      const chords = readHarmony(section.harmony, piece.beatsPerBar);
      for (const { key, beat, beats } of planPart(part, section, piece)) {
        // Short notes may pass by. Whoever stays longer has to fit.
        if (beats < 2) continue;
        const chord = chords.filter((it) => it.beat <= beat).at(-1)!;
        for (const other of [chord.bass, ...chord.keys]) {
          // A half step above another note is the one distance that hurts. The
          // other way around, a half step below, is a dreamy "major seven".
          expect((key - other + 120) % 12, `beat ${beat}, key ${key} on ${other}`).not.toBe(1);
        }
      }
    },
  );

  it('repeats from a section that exists', () => {
    for (const { sections, repeatFrom } of PIECES) expect(sections[repeatFrom]).toBeDefined();
  });

  it('gives every planet something new for every single discovery', () => {
    const [, twilight, ice, lava] = PIECES;
    for (const { sections } of [twilight, ice, lava]) {
      const steps = new Set(sections.flatMap(({ parts }) => parts.map(({ from }) => from ?? 0)));
      expect([...steps].sort()).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
    }
  });
});

describe('the workshop', () => {
  const everyInstrument = [
    ...Object.entries(ENSEMBLES).map(([name, it]) => ({
      name,
      make: () => renderEnsemble(it, 293.7, fakeRandom(9)),
    })),
    ...Object.entries(STRUCK).map(([name, it]) => ({
      name,
      make: () => renderStruck(it, 293.7, fakeRandom(9)),
    })),
    { name: 'hall', make: () => renderHall(44100, fakeRandom(9)) },
  ];

  it.each(everyInstrument)('makes clean numbers for $name', ({ make }) => {
    const { left, right } = make();
    for (const side of [left, right]) {
      let loudest = 0;
      let isClean = true;
      for (const value of side) {
        loudest = Math.max(loudest, Math.abs(value));
        isClean &&= Number.isFinite(value);
      }
      expect(isClean).toBe(true);
      expect(loudest).toBeGreaterThan(0.05);
      expect(loudest).toBeLessThan(1);
    }
  });

  it('repeats a held note without a jump', () => {
    const { left, loop } = renderEnsemble(ENSEMBLES.strings, 293.7, fakeRandom(4));
    const at = (seconds: number): number => Math.round(seconds * 32000);
    const steps = Array.from({ length: 2000 }, (_, i) => Math.abs(left[i + 5001] - left[i + 5000]));
    // From the last number of the loop back to its first one.
    const jump = Math.abs(left[at(loop!.start)] - left[at(loop!.end) - 1]);
    expect(jump).toBeLessThanOrEqual(Math.max(...steps));
  });
});
