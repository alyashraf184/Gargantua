import { describe, expect, it } from 'vitest';
import { ladderIn, PLAIN_LADDER, stepOf } from '../src/audio/music/ladder';
import { PIECES } from '../src/audio/music/musicPlayer';
import { TEA_MUSIC, together } from '../src/audio/music/pieces/tea';
import { readHarmony, readTune, type Chord } from '../src/audio/music/notation';
import { replyKeysOf, replyTo, type Cue, type Occasion } from '../src/audio/music/replies';
import { clockOf } from '../src/audio/music/tempo';
import { beatsOf, keysOf, planPart, type Part, type Piece, type Section } from '../src/audio/music/score';
import { renderEnsemble, ENSEMBLES } from '../src/audio/workshop/ensemble';
import { renderStruck, STRUCK } from '../src/audio/workshop/struck';
import { renderHall } from '../src/audio/workshop/hall';
import { keyOf } from '../src/audio/noteMath';
import { PLANETS } from '../src/data/planets';
import { SONG } from '../src/data/song';

/** Always the same "random" numbers, so a test never fails by bad luck. */
function fakeRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

const NAMES = ['theme', 'flight', 'twilight', 'twilight truth', 'ice', 'storm', 'deep', 'bare', 'lava', 'floes', 'ash', 'blue', 'approach', 'together', ...Object.keys(TEA_MUSIC).map((place) => `tea on ${place}`)];
/** They do not belong to the discoveries of a planet. */
const FOR_EVERYBODY = ['theme', 'flight', 'approach', 'together', ...NAMES.filter((name) => name.startsWith('tea'))];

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
    const onPlanets = PIECES.filter((_, i) => !FOR_EVERYBODY.includes(NAMES[i]!));
    expect(onPlanets).toHaveLength(PLANETS.length + SECOND_VERSIONS.length);
    for (const { sections } of onPlanets) {
      const steps = new Set(sections.flatMap(({ parts }) => parts.map(({ from }) => from ?? 0)));
      expect([...steps].sort()).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
    }
  });
});

describe('the song of Lima', () => {
  const pieceOf = (planetId: string): Piece => TEA_MUSIC[PLANETS.find(({ id }) => id === planetId)!.terrain];
  /** Every tune of a section, without the chords below it. */
  const tunesOf = (section: Section, piece: Piece) =>
    section.parts.flatMap((part) => (part.play === 'tune' || part.play === 'solo' ? [{ on: part.on as string, notes: planPart(part, section, piece) }] : []));

  it('begins with the nine notes of the nine lights, on every planet', () => {
    const nine = SONG.map(({ note }) => keyOf(note) % 12);
    for (const { id } of PLANETS) {
      const piece = pieceOf(id);
      const [lead] = tunesOf(piece.sections[0]!, piece);
      expect(lead!.notes.slice(0, 9).map(({ key }) => key % 12), id).toEqual(nine);
    }
  });

  it('has another player on every planet', () => {
    const players = PLANETS.map(({ id }) => JSON.stringify(pieceOf(id).sections[0]!.parts[3]));
    expect(new Set(players).size).toBe(PLANETS.length);
  });

  it('waits for an answer at the camps, and nobody gives one', () => {
    for (const { id } of PLANETS) {
      const piece = pieceOf(id);
      for (const section of piece.sections.slice(0, 2)) {
        const tunes = tunesOf(section, piece);
        expect(tunes).toHaveLength(1);
        const answer = tunes[0]!.notes.filter(({ beat }) => beat >= 16);
        // At most the first two notes once more.
        expect(answer.length).toBeLessThanOrEqual(2);
      }
    }
  });

  it('is answered by somebody else as soon as you sit next to her', () => {
    for (const section of together.sections.slice(0, 2)) {
      const tunes = tunesOf(section, together);
      const hers = tunes.find(({ on }) => on === 'piano')!;
      const yours = tunes.find(({ on }) => on === 'cello')!;
      expect(hers.notes.every(({ beat }) => beat < 16)).toBe(true);
      expect(yours.notes.every(({ beat }) => beat >= 16)).toBe(true);
      expect(yours.notes.length).toBeGreaterThan(5);
    }
  });
});

/** What you hear in Reality View, on planets that have their own music for it. */
const SECOND_VERSIONS = NAMES.flatMap((name, i) => {
  const first = NAMES.indexOf(name.replace(' truth', ''));
  return name.endsWith(' truth') ? [{ name, truth: PIECES[i], dream: PIECES[first] }] : [];
});

describe.each(SECOND_VERSIONS)('the music of Reality View: $name', ({ truth, dream }) => {
  it('has the same chords and the same clock, so both can play at the same time', () => {
    expect(truth.sections.map(({ harmony }) => harmony)).toEqual(dream.sections.map(({ harmony }) => harmony));
    expect(truth).toMatchObject({ beatSeconds: dream.beatSeconds, beatsPerBar: dream.beatsPerBar, repeatFrom: dream.repeatFrom });
    truth.sections.forEach((section, i) => {
      const [one, other] = [clockOf(section, truth), clockOf(dream.sections[i], dream)];
      for (let beat = 0; beat <= beatsOf(section, truth); beat++) expect(one(beat)).toBe(other(beat));
    });
  });

  it('sounds different: other instruments play the tune', () => {
    const singers = ({ sections }: Piece): Set<string> =>
      new Set(sections.flatMap(({ parts }) => parts.flatMap((it) => (it.play === 'tune' && !it.from ? [it.on] : []))));
    expect([...singers(truth)].filter((it) => singers(dream).has(it))).toEqual([]);
  });
});

describe('the tempo', () => {
  const sections = PIECES.flatMap((piece) => piece.sections.map((section) => ({ piece, section })));

  it('always runs forward, and never changes much', () => {
    for (const { piece, section } of sections) {
      const clock = clockOf(section, piece);
      expect(clock(0)).toBe(0);
      for (let beat = 0; beat < beatsOf(section, piece); beat += 0.25) {
        const speed = (clock(beat + 0.25) - clock(beat)) / (0.25 * piece.beatSeconds);
        expect(speed).toBeGreaterThan(0.9);
        expect(speed).toBeLessThan(1.55);
      }
    }
  });

  it('gives back at the end of a phrase what it took at the start', () => {
    for (const { piece, section } of sections) {
      const beats = beatsOf(section, piece);
      const extra = (section.slowing ?? 0) * 2 * piece.beatsPerBar;
      expect(clockOf(section, piece)(beats)).toBeCloseTo((beats + extra) * piece.beatSeconds);
    }
  });
});

describe('answers to the player', () => {
  const occasions: Occasion[] = ['stone', 'scan', 'planet', 'chorus'];
  const answering = PIECES.filter(({ answers }) => answers);
  const [chord, next] = readHarmony('G2: B3 D4 G4 | C2: Eb3 G3 C4', 4);
  const cue: Cue = { chord, next, untilPulse: 0.2, pulse: 0.4, untilNext: 1.5 };

  it('only uses notes of the chord that sounds at that moment', () => {
    for (const occasion of occasions) {
      for (const { key, delay } of replyTo(occasion, cue, 3)) {
        const { bass, keys } = delay < cue.untilNext ? chord : next;
        const names = [bass, ...keys].map((it) => it % 12);
        expect(names, `${occasion} after ${delay} s`).toContain(key % 12);
      }
    }
  });

  it('gives every stone its own voice', () => {
    const lowest = [0, 1, 2, 3, 4].map((voice) => replyTo('stone', cue, voice)[0]!.key);
    expect(new Set(lowest).size).toBeGreaterThanOrEqual(4);
  });

  it('needs no note that was not prepared', () => {
    expect(answering).toHaveLength(PLANETS.length + SECOND_VERSIONS.length + 1);
    for (const piece of answering) {
      const prepared = new Set(replyKeysOf(piece).map(({ on, key }) => `${on} ${key}`));
      for (const { harmony } of piece.sections) {
        const chords = readHarmony(harmony, piece.beatsPerBar);
        chords.forEach((it, i) => {
          const now = { ...cue, chord: it, next: chords[(i + 1) % chords.length]! };
          for (const occasion of occasions) {
            for (const { on, key } of replyTo(occasion, now, 4)) expect(prepared).toContain(`${on} ${key}`);
          }
        });
      }
    }
  });
});

describe('the notes of shards, gates and bounces', () => {
  /** Every chord of the game, together with the one that follows it. */
  const moments = PIECES.flatMap((piece) =>
    piece.sections.flatMap(({ harmony }) => {
      const chords = readHarmony(harmony, piece.beatsPerBar);
      return chords.map((chord, i) => ({ chord, next: chords[(i + 1) % chords.length]! }));
    }),
  );

  const rubs = (key: number, { bass, keys }: Chord): boolean =>
    [bass, ...keys].some((other) => (key - other + 120) % 12 === 1);

  it('never rub against the chord that sounds, in the whole game', () => {
    for (const { chord, next } of moments) {
      for (const key of ladderIn({ chord, next, untilNext: 1 })) expect(rubs(key, chord)).toBe(false);
    }
  });

  it('nearly always fit the next chord, too, because glass rings for a while', () => {
    const all = moments.flatMap(({ chord, next }) =>
      ladderIn({ chord, next, untilNext: 1 }).map((key) => rubs(key, next)),
    );
    expect(all.filter(Boolean).length / all.length).toBeLessThan(0.01);
  });

  it('always climb, and stay as high as they were', () => {
    for (const { chord, next } of moments) {
      for (const untilNext of [0.1, 1]) {
        const ladder = ladderIn({ chord, next, untilNext });
        expect(ladder.length).toBeGreaterThanOrEqual(5);
        expect(ladder[0]).toBeGreaterThanOrEqual(PLAIN_LADDER[0]!);
        expect(ladder.at(-1)).toBeLessThanOrEqual(PLAIN_LADDER.at(-1)!);
        ladder.slice(1).forEach((key, i) => expect(key - ladder[i]!).toBeGreaterThanOrEqual(2));
      }
    }
  });

  it('take the next chord if this one is almost over', () => {
    const [chord, next] = readHarmony('G2: B3 D4 G4 | C2: Eb3 G3 C4', 4) as [Chord, Chord];
    const ladder = ladderIn({ chord, next, untilNext: 0.1 });
    expect(ladder.map((key) => key % 12)).toContain(keyOf('Eb5') % 12);
  });

  it('start at the bottom of the ladder and end at its top', () => {
    expect(stepOf(PLAIN_LADDER, 0)).toBe(PLAIN_LADDER[0]);
    expect(stepOf(PLAIN_LADDER, 1, 1)).toBe(PLAIN_LADDER.at(-1));
    expect(stepOf([70, 72], 1, 5)).toBe(72);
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
