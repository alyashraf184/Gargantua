/**
 * Raw sound made from random numbers. Nothing here is a recording.
 *
 * Noise is what you hear between two radio stations. "White" is a bright hiss,
 * "pink" is softer, like wind, and "brown" is a deep rumble, like a waterfall
 * far away. Filters later carve wind, steps, engines and lava out of it.
 */
export type NoiseColor = 'white' | 'pink' | 'brown';

/** Long enough that nobody notices when it starts again. */
const NOISE_SECONDS = 12;
/** The end of the noise is blended into its start, so repeating it is seamless. */
const BLEND_SECONDS = 0.4;
/** All three colors are brought to this same average loudness. */
const NOISE_LOUDNESS = 0.25;

export function makeNoise(context: BaseAudioContext, color: NoiseColor): AudioBuffer {
  const { sampleRate } = context;
  const length = Math.floor(NOISE_SECONDS * sampleRate);
  const blend = Math.floor(BLEND_SECONDS * sampleRate);
  const raw = colorNoise(color, length + blend);

  const buffer = context.createBuffer(1, length, sampleRate);
  const samples = buffer.getChannelData(0);
  let energy = 0;
  for (let i = 0; i < length; i++) {
    const t = Math.min(1, i / blend);
    // Square roots keep the loudness steady while one part turns into the other.
    samples[i] = i < blend ? raw[i] * Math.sqrt(t) + raw[length + i] * Math.sqrt(1 - t) : raw[i];
    energy += samples[i] ** 2;
  }
  const scale = NOISE_LOUDNESS / Math.sqrt(energy / length);
  for (let i = 0; i < length; i++) samples[i] *= scale;
  return buffer;
}

function colorNoise(color: NoiseColor, length: number): Float32Array {
  const samples = new Float32Array(length);
  // Each of these follows the hiss at its own speed. Mixed together, the slow
  // ones add depth and the fast ones add air, which is what makes noise pink.
  let slow = 0;
  let middle = 0;
  let fast = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    if (color === 'white') {
      samples[i] = white;
    } else if (color === 'pink') {
      slow = 0.99765 * slow + white * 0.099046;
      middle = 0.963 * middle + white * 0.2965164;
      fast = 0.57 * fast + white * 1.0526913;
      samples[i] = slow + middle + fast + white * 0.1848;
    } else {
      slow = 0.996 * slow + white * 0.02;
      samples[i] = slow;
    }
  }
  return samples;
}
