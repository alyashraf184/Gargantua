import { between, frequencyOfKey } from '../noteMath';
import type { Studio } from '../studio';
import type { Soloist } from './score';

/** One note of a phrase, in seconds on the audio clock. */
export interface SungNote {
  key: number;
  at: number;
  seconds: number;
  /** 0 to about 1: how much weight this note has in the tune. */
  force: number;
}

/** What makes the difference between a singer and a cello. */
interface Character {
  /** Brings both soloists to the loudness of the rest of the orchestra. */
  level: number;
  /** Loudness of each overtone, starting with the tone itself. */
  overtones: readonly number[];
  /** The pitches that a mouth, or a wooden body, makes stronger. */
  body: readonly { pitch: number; boost: number; q: number }[];
  /**
   * Everything above this is muffled. A quiet voice is nearly closed ("oo") and
   * opens on long and strong notes ("ah").
   */
  brightness: { closed: number; open: number };
  /** Trembling of a long note: how often per second, how far, and how soon. */
  vibrato: { rate: number; cents: number; after: number };
  /** How quickly it slides to the next note, and how softly it begins. In seconds. */
  slide: number;
  attack: number;
  breath: { pitch: number; level: number };
}

const falling = (count: number, power: number): number[] =>
  Array.from({ length: count }, (_, i) => 1 / (i + 1) ** power);

const CHARACTERS: Readonly<Record<Soloist, Character>> = {
  // Someone who sings without words, very far away.
  voice: {
    level: 0.25,
    overtones: falling(18, 1.7),
    body: [
      { pitch: 640, boost: 8, q: 1.5 },
      { pitch: 1150, boost: 5, q: 2 },
      { pitch: 2900, boost: 9, q: 3 },
    ],
    brightness: { closed: 1900, open: 4600 },
    vibrato: { rate: 5.3, cents: 27, after: 0.45 },
    slide: 0.055,
    attack: 0.32,
    breath: { pitch: 2600, level: 0.02 },
  },
  cello: {
    level: 0.52,
    overtones: falling(28, 1.05),
    body: [
      { pitch: 230, boost: 4, q: 1.2 },
      { pitch: 480, boost: 4, q: 1.6 },
      { pitch: 900, boost: -5, q: 1.4 },
      { pitch: 1700, boost: 3, q: 1.5 },
    ],
    brightness: { closed: 1500, open: 3000 },
    vibrato: { rate: 5, cents: 15, after: 0.28 },
    slide: 0.035,
    attack: 0.13,
    breath: { pitch: 1900, level: 0.014 },
  },
  // A wooden flute. More air than tone when it is quiet.
  flute: {
    level: 0.4,
    overtones: [1, 0.3, 0.2, 0.06, 0.035, 0.012],
    body: [
      { pitch: 820, boost: 3, q: 1 },
      { pitch: 2300, boost: 4, q: 1.4 },
    ],
    brightness: { closed: 1700, open: 5200 },
    vibrato: { rate: 4.7, cents: 13, after: 0.5 },
    slide: 0.022,
    attack: 0.1,
    breath: { pitch: 2100, level: 0.075 },
  },
};

/** The voice lets go of the last note this slowly, in seconds. */
const LAST_BREATH = 1.1;

/**
 * Plays a whole phrase in one breath.
 *
 * Between two notes the tone never stops: it slides. The trembling only starts
 * once a note has settled, and every long note swells and then relaxes. These
 * three things together are what makes a line sound sung instead of typed.
 */
export function playPhrase(
  { context, noise }: Studio,
  target: AudioNode,
  who: Soloist,
  notes: readonly SungNote[],
): void {
  const { level, overtones, body, brightness, vibrato, slide, attack, breath } = CHARACTERS[who];
  const first = notes[0];
  const last = notes[notes.length - 1];
  const end = last.at + last.seconds;
  const over = end + LAST_BREATH * 1.6;

  const loudness = new GainNode(context, { gain: 0 });
  const output = new BiquadFilterNode(context, { type: 'lowpass', frequency: brightness.closed, Q: 0.3 });
  output.connect(new GainNode(context, { gain: level })).connect(target);
  const shaped = body.reduce<AudioNode>((from, { pitch, boost, q }) => {
    const part = new BiquadFilterNode(context, {
      type: 'peaking',
      frequency: pitch,
      gain: boost,
      Q: q,
    });
    from.connect(part);
    return part;
  }, loudness);
  shaped.connect(output);

  const periodicWave = new PeriodicWave(context, {
    real: new Float32Array(overtones.length + 1),
    imag: new Float32Array([0, ...overtones]),
  });
  // Two throats, almost in tune. One alone sounds like an old radio.
  const tones = [
    { detune: -3, level: 0.62 },
    { detune: 5, level: 0.38 },
  ].map(({ detune, level }) => {
    const tone = new OscillatorNode(context, { periodicWave, detune });
    tone.connect(new GainNode(context, { gain: level })).connect(loudness);
    return tone;
  });

  const tremble = new OscillatorNode(context, { frequency: vibrato.rate * between(0.96, 1.04) });
  const trembleDepth = new GainNode(context, { gain: 0 });
  tremble.connect(trembleDepth);
  for (const tone of tones) trembleDepth.connect(tone.detune);

  const air = new AudioBufferSourceNode(context, { buffer: noise('pink'), loop: true });
  air
    .connect(new BiquadFilterNode(context, { type: 'bandpass', frequency: breath.pitch, Q: 0.8 }))
    .connect(new GainNode(context, { gain: breath.level }))
    .connect(loudness);

  for (const { frequency } of tones) {
    // It reaches the first note from slightly below, as singers do.
    const pitch = frequencyOfKey(first.key);
    frequency.setValueAtTime(pitch * 0.975, first.at);
    frequency.setTargetAtTime(pitch, first.at, 0.07);
    for (const { key, at } of notes.slice(1)) {
      frequency.setTargetAtTime(frequencyOfKey(key), at - slide, slide);
    }
  }

  loudness.gain.setValueAtTime(0, first.at);
  const openTo = (share: number): number => brightness.closed * (brightness.open / brightness.closed) ** share;
  for (const { at, seconds, force } of notes) {
    const isFirst = at === first.at;
    const rise = isFirst ? attack : 0.1;
    if (!isFirst) loudness.gain.setTargetAtTime(0.76 * force, at - 0.05, 0.03);
    loudness.gain.setTargetAtTime(0.92 * force, at, rise / 2);
    output.frequency.setTargetAtTime(openTo(force * 0.6), at, 0.08);
    if (seconds > 0.9) {
      // The long note is the heart of singing: it blooms, opens, and lets go.
      loudness.gain.setTargetAtTime(1.12 * force, at + rise, seconds * 0.18);
      output.frequency.setTargetAtTime(openTo(force), at + rise, seconds * 0.2);
      loudness.gain.setTargetAtTime(0.76 * force, at + seconds * 0.62, seconds * 0.16);
      output.frequency.setTargetAtTime(openTo(0.35), at + seconds * 0.62, seconds * 0.2);
    }
    trembleDepth.gain.setTargetAtTime(vibrato.cents * 0.15, at, 0.06);
    if (seconds > vibrato.after) {
      trembleDepth.gain.setTargetAtTime(vibrato.cents, at + vibrato.after, 0.3);
    }
  }
  loudness.gain.setTargetAtTime(0, end, LAST_BREATH / 4);

  for (const source of [...tones, tremble, air]) {
    source.start(first.at);
    source.stop(over);
  }
  // Without this the browser would keep the filters connected to a desk that is gone.
  tones[0].addEventListener('ended', () => output.disconnect(), { once: true });
}
