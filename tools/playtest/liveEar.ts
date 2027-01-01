import { RECIPES } from '../../src/audio/effectRecipes';
import type { Sound, SoundOptions } from '../../src/audio/gameAudio';
import type { Orchestra } from '../../src/audio/music/orchestra';
import { SoundEngine } from '../../src/audio/soundEngine';

/** This runs inside of Chrome. It plays sounds without speakers, and measures them. */

export interface Measured {
  /** The same measure that radio stations use. 0 is as loud as possible, and -60 is nearly nothing. */
  loudness: number;
  /** The highest point of the wave. Above 0, a sound is distorted. */
  peak: number;
}

declare global {
  interface Window {
    liveEar?: { sounds: Sound[]; measure(sound: Sound, options?: SoundOptions): Promise<Measured> };
  }
}

const RATE = 48_000;
const SECONDS = 8;
/** Loudness is measured over this many seconds at a time. */
const WINDOW = 0.4;

const inDecibels = (value: number): number => 20 * Math.log10(value);

async function measure(sound: Sound, options: SoundOptions = {}): Promise<Measured> {
  const context = new OfflineAudioContext(2, RATE * SECONDS, RATE);
  // Without music, the orchestra has nothing to do.
  const nobody = new Proxy({}, { get: () => () => undefined }) as Orchestra;
  const engine = new SoundEngine(context, nobody);
  engine.setVolume(1);
  engine.setBalance(0, 1);
  engine.play(sound, options);
  const buffer = await context.startRendering();
  const peak = Math.max(...[0, 1].map((channel) => highest(buffer.getChannelData(channel))));
  return { loudness: await loudnessOf(buffer), peak: inDecibels(peak) };
}

const highest = (samples: Float32Array): number => samples.reduce((most, it) => Math.max(most, Math.abs(it)), 0);

/** How loud the loudest moment of a sound is for a person. */
async function loudnessOf(buffer: AudioBuffer): Promise<number> {
  // An ear hears high sounds better than low ones, and these two filters do the same.
  const context = new OfflineAudioContext(2, buffer.length, RATE);
  const source = new AudioBufferSourceNode(context, { buffer });
  source
    .connect(new BiquadFilterNode(context, { type: 'highshelf', frequency: 1682, gain: 4 }))
    .connect(new BiquadFilterNode(context, { type: 'highpass', frequency: 38, Q: 0.5 }))
    .connect(context.destination);
  source.start();
  const heard = await context.startRendering();
  const [left, right] = [heard.getChannelData(0), heard.getChannelData(1)];
  const size = RATE * WINDOW;
  let loudest = 0;
  for (let from = 0; from + size < left.length; from += size / 4) {
    let sum = 0;
    for (let i = from; i < from + size; i++) sum += left[i] ** 2 + right[i] ** 2;
    loudest = Math.max(loudest, sum / size);
  }
  return inDecibels(Math.sqrt(loudest)) - 0.691;
}

window.liveEar = { sounds: Object.keys(RECIPES) as Sound[], measure };
