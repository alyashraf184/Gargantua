import type { Instrument } from '../workshop/craft';
import { readHarmony, type Chord } from './notation';
import { noteOfChord, type Piece } from './score';

/** Moments in the game that the orchestra answers. */
export type Occasion = 'stone' | 'scan' | 'planet' | 'chorus';

/** What the orchestra knows when it has to answer. */
export interface Cue {
  chord: Chord;
  /** The chord after this one. A long note should still fit there. */
  next: Chord;
  /** Seconds until the next half beat, and the length of a half beat. */
  untilPulse: number;
  pulse: number;
  /** Seconds until the next chord begins. */
  untilNext: number;
}

export interface ReplyNote {
  on: Instrument;
  key: number;
  /** Seconds from now. */
  delay: number;
  seconds: number;
  force: number;
}

/** Quick notes that run up like a hand over strings follow each other this fast. */
const RUN = 0.085;
/** There are five stones on every planet, and each one has its own note. */
const VOICES = 5;
/**
 * All five stones together sing the song of Lima. She sang to herself out here, and they have
 * never forgotten it. It is the shape of her song, with the notes of the chord that sounds.
 * The numbers are notes of the chord, and half beats.
 */
const LIMAS_SONG = [
  { index: 2, beat: 0 }, { index: 3, beat: 1 }, { index: 4, beat: 2 },
  { index: 5, beat: 4 }, { index: 4, beat: 5 }, { index: 3, beat: 6 },
  { index: 6, beat: 8 }, { index: 5, beat: 9 }, { index: 3, beat: 10 },
] as const;
/** The stones begin with this note of the chord, and climb from there. */
const LOWEST_VOICE = 1;

/**
 * Everything here is taken from the chord that sounds at this very moment. So
 * whatever the player does, and whenever they do it, it belongs to the music.
 */
export function replyTo(occasion: Occasion, cue: Cue, voice = 0): ReplyNote[] {
  const { chord, next, untilPulse, pulse, untilNext } = cue;
  /** A note that comes a bit later may already belong to the next chord. */
  const at = (delay: number, index: number, shift = 0): { key: number; delay: number } => ({
    key: noteOfChord(delay < untilNext ? chord : next, index) + shift,
    delay,
  });
  /** A chord that swells and is gone before the next one comes. */
  const swell = (on: Instrument, force: number, shift = 0): ReplyNote[] =>
    chord.keys.map((key) => ({
      on,
      key: key + shift,
      delay: 0.05,
      seconds: Math.max(1.6, untilNext - 0.3),
      force,
    }));

  switch (occasion) {
    case 'stone': {
      const key = lastingNote(cue, voice + LOWEST_VOICE) + 12;
      const answer = [2, 3, 4, 6].map((step, i) => ({
        on: 'harp' as const,
        // The harp waits for the beat, and then it plays along.
        ...at(untilPulse + (i + 1) * pulse, voice + step, 12),
        seconds: pulse * 2,
        force: 0.42 - i * 0.07,
      }));
      return [
        { on: 'bowls', key, delay: 0, seconds: 7, force: 1 },
        { on: 'bowls', key: key - 12, delay: 0.02, seconds: 7, force: 0.5 },
        ...answer,
      ];
    }
    case 'scan': {
      const run = [2, 3, 4, 6].map((index, i) => ({
        on: 'kalimba' as const,
        ...at(i * RUN, index, 12),
        seconds: i === 3 ? 1.6 : 0.5,
        force: 0.6 + i * 0.1,
      }));
      return [
        ...run,
        { on: 'bells', ...at(3 * RUN, 6, 12), seconds: 3, force: 0.55 },
        ...swell('halo', 0.5),
      ];
    }
    case 'planet':
    case 'chorus': {
      const isChorus = occasion === 'chorus';
      const climb = Array.from({ length: 11 }, (_, i) => ({
        on: 'harp' as const,
        ...at(i * RUN * 0.8, i),
        seconds: 1.5,
        force: 0.42 + i * 0.03,
      }));
      const crown = isChorus
        ? LIMAS_SONG.map(({ index, beat }) => ({
            on: 'bowls' as const,
            ...at(untilPulse + (beat + 2) * pulse, index),
            seconds: 5,
            force: 0.75,
          }))
        : [4, 5, 6, 7, 6].map((index, i) => ({ on: 'bells' as const, ...at(untilPulse + (i + 2) * pulse, index, 12), seconds: 5, force: 0.75 }));
      return [
        ...climb,
        ...crown,
        ...swell('choir', isChorus ? 1 : 0.7),
        ...swell('halo', 0.6, 12),
      ];
    }
  }
}

/**
 * The closest note of this chord that will not rub against the next one. Only a
 * half step above another note hurts. A half step below it is a dreamy sound.
 */
function lastingNote({ chord, next }: Cue, index: number): number {
  const rubs = (key: number): boolean =>
    [next.bass, ...next.keys].some((other) => (key - other + 120) % 12 === 1);
  for (const offset of [0, 1, -1, 2]) {
    const key = noteOfChord(chord, Math.max(0, index + offset));
    if (!rubs(key)) return key;
  }
  return noteOfChord(chord, index);
}

/** Every note an answer could ever need, so the workshop can prepare them. */
export function replyKeysOf(piece: Piece): { on: Instrument; key: number }[] {
  const chords = piece.sections.flatMap(({ harmony }) => {
    const all = readHarmony(harmony, piece.beatsPerBar);
    return all.map((chord, i) => ({ chord, next: all[(i + 1) % all.length] }));
  });
  // Late notes take the next chord, so ask once with much time and once with none.
  const cues = chords.flatMap((it) =>
    [0.001, 100].map((untilNext) => ({ ...it, untilNext, untilPulse: 0, pulse: 1 })),
  );
  return cues.flatMap((cue) => {
    const stones = Array.from({ length: VOICES }, (_, voice) => replyTo('stone', cue, voice)).flat();
    return [...stones, ...replyTo('scan', cue), ...replyTo('planet', cue), ...replyTo('chorus', cue)];
  });
}
