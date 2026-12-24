import { between, frequencyOf, shiftByCents, type Note } from './noteMath';
import type { Envelope, Voice } from './voice';

/**
 * Our instruments. Every one adds its parts to a voice, so a melody of several
 * notes can live in a single voice.
 */

interface Played {
  frequency: number;
  gain: number;
  /** Seconds to wait after the start of the voice. */
  delay?: number;
}

/** A kalimba is a small wooden box with metal tongues, plucked with the thumbs. */
export function kalimba(voice: Voice, { frequency, gain, delay }: Played): void {
  // Short tongues (high notes) go quiet sooner than long ones.
  const release = Math.min(2.4, 520 / frequency + 0.5);
  const ring = (ratio: number, loudness: number, seconds: number): void => {
    const envelope = { attack: 0.004, release: seconds };
    voice.tone({ frequency: frequency * ratio, gain: gain * loudness, envelope, delay });
  };
  ring(1, 0.8, release);
  ring(2, 0.12, release * 0.5);
  ring(5.8, 0.06, 0.12);
  // The thumb leaving the metal.
  voice.hiss({
    color: 'pink',
    filter: { type: 'bandpass', frequency: 1700, q: 1.2 },
    gain: gain * 0.5,
    envelope: { attack: 0.002, release: 0.03 },
    delay,
  });
}

/**
 * A struck wine glass. Its overtones do not fit a normal scale (2.32 times the
 * main tone, 4.25 times, ...), and that is exactly why it sounds like glass.
 */
export function glass(voice: Voice, { frequency, gain, delay }: Played, seconds: number): void {
  const ring = (ratio: number, loudness: number, share: number): void => {
    const envelope = { attack: 0.006, release: seconds * share };
    voice.tone({ frequency: frequency * ratio, gain: gain * loudness, envelope, delay });
  };
  // Two almost equal tones drift against each other: a slow, soft shimmer.
  ring(1, 0.45, 1);
  ring(1.0022, 0.35, 0.9);
  ring(2.32, 0.12, 0.45);
  ring(4.25, 0.04, 0.2);
}

/** A high note that fades in and out without any beginning you could point at. */
export function starlight(voice: Voice, note: Played, envelope: Envelope): void {
  const { frequency, gain, delay } = note;
  voice.tone({ frequency, gain: gain * 0.6, envelope, delay });
  voice.tone({ frequency: shiftByCents(frequency, 7), gain: gain * 0.4, envelope, delay });
}

interface PadOptions {
  notes: readonly Note[];
  gain: number;
  /** Everything above this pitch is muffled. Low numbers are dark and warm. */
  brightness: number;
  type?: OscillatorType;
  envelope?: Envelope;
  delay?: number;
}

/**
 * A soft chord that swells up slowly. Musicians call it a pad. Each note gets a
 * quieter twin that is very slightly out of tune. The two drift in and out of
 * step, and that is what makes a computer tone sound warm.
 *
 * The distance between the two is tiny and keeps changing, like in an old
 * instrument that never stays quite in tune. With a fixed distance the chord
 * would throb in a regular rhythm, like a machine.
 */
export function pad(voice: Voice, options: PadOptions): void {
  const { notes, gain, brightness, type = 'triangle', envelope, delay } = options;
  const muffle = voice.filter({ type: 'lowpass', frequency: brightness, q: 0.5 });
  voice.sway(muffle.frequency, brightness * 0.35, between(11, 19));
  const share = gain / Math.sqrt(notes.length);
  for (const note of notes) {
    const frequency = frequencyOf(note);
    const apart = between(0.05, 0.16) + frequency * between(0.0006, 0.0018);
    const part = { type, envelope, delay, into: muffle };
    voice.tone({ ...part, frequency, gain: share * 0.64 });
    const twin = voice.tone({ ...part, frequency: frequency + apart, gain: share * 0.36 });
    voice.sway(twin.pitch, apart * 1.6, between(13, 29));
  }
}

/** People singing "ooh" far away. The pitch of every singer wobbles a little. */
export function choir(
  voice: Voice,
  notes: readonly Note[],
  gain: number,
  envelope: Envelope,
): void {
  // This filter is the shape of the mouth. It lifts the tones around 600 Hz.
  const mouth = voice.filter({ type: 'lowpass', frequency: 620, q: 5 });
  const share = gain / (2 * Math.sqrt(notes.length));
  for (const note of notes) {
    for (const cents of [between(-13, -5), between(5, 13)]) {
      const frequency = shiftByCents(frequencyOf(note), cents);
      const part = { gain: share, envelope, into: mouth };
      const singer = voice.tone({ type: 'sawtooth', frequency, ...part });
      voice.sway(singer.pitch, frequency * 0.004, between(0.17, 0.25));
    }
  }
}

/** A bubble bursting: a short, low tone that jumps upwards. */
export function bubble(voice: Voice, { frequency, gain, delay }: Played): void {
  const envelope = { attack: 0.03, release: between(0.09, 0.2) };
  voice.tone({ frequency, glideTo: frequency * between(1.7, 2.6), gain, envelope, delay });
}

/** Something heavy meeting the ground: a low tone that falls quickly. */
export function thump(voice: Voice, { frequency, gain, delay }: Played, seconds: number): void {
  const envelope = { attack: 0.005, release: seconds };
  voice.tone({ frequency, glideTo: frequency * 0.5, gain, envelope, delay });
  // Small speakers cannot play very low tones. This one they can.
  voice.tone({
    type: 'triangle',
    frequency: frequency * 2.2,
    glideTo: frequency,
    gain: gain * 0.3,
    envelope: { attack: 0.004, release: seconds * 0.5 },
    delay,
  });
}
