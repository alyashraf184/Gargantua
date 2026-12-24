import { beatsOf, type Piece, type Section } from './score';

/** Musicians think in groups of this many bars, and breathe in between. */
const PHRASE_BARS = 4;
/** How much a phrase leans forward at first and holds back at its end. */
const USUAL_BREATH = 0.022;
/** A section that slows down does so over its last bars. */
const SLOWING_BARS = 2;

/** Tells at which second a beat sounds. Both are counted from the section's start. */
export type Clock = (beat: number) => number;

/**
 * A machine gives every beat the same length. People do not: they flow forward
 * into a phrase and take their time where it ends. Nobody notices the change
 * itself, but without it music sounds like a ticking clock.
 */
export function clockOf(section: Section, piece: Piece): Clock {
  const { beatSeconds, beatsPerBar, breath = USUAL_BREATH } = piece;
  const beats = beatsOf(section, piece);
  const phrase = PHRASE_BARS * beatsPerBar;
  const slowingBeats = SLOWING_BARS * beatsPerBar;
  return (beat) => {
    const start = Math.floor(Math.min(beat, beats - 0.001) / phrase) * phrase;
    const length = Math.min(phrase, beats - start);
    const x = (beat - start) / length;
    // This curve starts 1 breath too fast and ends 2 breaths too slow, and it
    // still arrives exactly on time.
    const breathed = start + length * (x + breath * (x ** 3 - x));
    const late = Math.max(0, beat - (beats - slowingBeats)) / slowingBeats;
    return (breathed + (section.slowing ?? 0) * slowingBeats * late ** 2) * beatSeconds;
  };
}
