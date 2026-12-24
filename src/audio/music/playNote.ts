import { frequencyOfKey } from '../noteMath';
import type { Instrument } from '../workshop/craft';
import type { Orchestra } from './orchestra';

/** How a held note begins and ends, in seconds. */
export interface Touch {
  attack: number;
  release: number;
}

/** Chords bloom, tunes are clearer. */
export const BLOOM: Touch = { attack: 1.2, release: 2.6 };
/** For the great moment of a piece: everybody, right on the beat. */
export const TOGETHER: Touch = { attack: 0.25, release: 2.2 };
export const CLEAR: Touch = { attack: 0.16, release: 0.9 };
export const LOW: Touch = { attack: 0.35, release: 1.6 };

/** Tiny differences in pitch, so the same key never sounds copied. In cents. */
const OUT_OF_TUNE = 4;
/** A bow or a mouth is nearly closed at first and then opens. In pitch. */
const OPENING = { closed: 900, open: 2300, force: 4600 };

/** Struck notes begin by themselves. After their length they are gently damped. */
const DAMP = 1.8;
/** A held note that lasts longer than this swells a little and then lets go. */
const LONG = 2.4;

/** These begin softly and dark, as people do. The others are the same all along. */
const OPENS: ReadonlySet<Instrument> = new Set(['strings', 'choir', 'horns']);

export interface Sounding {
  on: Instrument;
  key: number;
  /** Both on the audio clock, in seconds. */
  at: number;
  end: number;
  /** 0 to about 1. Harder means louder and also brighter. */
  force: number;
  /** Only for instruments that can hold a note. */
  touch: Touch;
}

/** Plays one finished note of an instrument into `target`. */
export function playNote(orchestra: Orchestra, target: AudioNode, note: Sounding): void {
  const { context } = target;
  const { on, key, at, end, force, touch } = note;
  const ready = orchestra.note(on, key);
  if (!ready) return;
  const { buffer, speed, loop } = ready;
  const source = new AudioBufferSourceNode(context, { buffer, playbackRate: speed });
  source.detune.value = (Math.random() * 2 - 1) * OUT_OF_TUNE;
  const volume = new GainNode(context, { gain: force });
  volume.connect(target);

  if (!loop) {
    source.connect(muffleFor(context, key, force)).connect(volume);
    volume.gain.setTargetAtTime(0, end + DAMP * 0.4, DAMP / 3);
    source.start(at);
    source.stop(end + DAMP * 2.4);
    return;
  }
  if (OPENS.has(on)) {
    const mouth = new BiquadFilterNode(context, { type: 'lowpass', frequency: OPENING.closed, Q: 0.2 });
    const isOpen = OPENING.open + OPENING.force * Math.min(1, force);
    mouth.frequency.setValueAtTime(OPENING.closed, at);
    mouth.frequency.setTargetAtTime(isOpen, at, touch.attack / 2);
    mouth.frequency.setTargetAtTime(OPENING.closed, end, touch.release / 2);
    source.connect(mouth).connect(volume);
  } else {
    source.connect(volume);
  }
  source.loop = true;
  source.loopStart = loop.start;
  source.loopEnd = loop.end;
  const risen = at + Math.min(touch.attack, end - at);
  const isLong = end - at > LONG;
  volume.gain.setValueAtTime(0, at);
  volume.gain.linearRampToValueAtTime(isLong ? force * 0.84 : force, risen);
  if (isLong) {
    volume.gain.linearRampToValueAtTime(force, Math.max(risen, at + (end - at) * 0.6));
    volume.gain.linearRampToValueAtTime(force * 0.84, end);
  }
  volume.gain.setTargetAtTime(0, end, touch.release / 4);
  // Starting anywhere in the loop means that no two notes tremble alike.
  source.start(at, Math.random() * loop.end);
  source.stop(end + touch.release * 1.7);
}

/**
 * Strike a key softly and it is not only quieter but also darker. This filter
 * takes the bright part away from soft notes and leaves strong ones alone.
 */
function muffleFor(context: BaseAudioContext, key: number, force: number): BiquadFilterNode {
  const octaves = 1.7 + 3.2 * Math.min(1, force);
  const frequency = Math.min(15000, frequencyOfKey(key) * 2 ** octaves);
  return new BiquadFilterNode(context, { type: 'lowpass', frequency, Q: 0.2 });
}
