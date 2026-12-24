/** Sound as plain numbers: how far a speaker is pushed, 32000 times a second. */
export interface Sample {
  left: Float32Array<ArrayBuffer>;
  right: Float32Array<ArrayBuffer>;
  /** For notes that can be held forever: the part to repeat, in seconds. */
  loop?: { start: number; end: number };
}

/** Numbers per second. The highest tone this can store is half of it, 16000. */
export const SAMPLE_RATE = 32000;

/** Gives numbers from 0 up to 1, like Math.random. Tests pass in a fake one. */
export type Random = () => number;

/** Average loudness that every finished note is brought to. */
const LOUDNESS = 0.1;

export function emptySample(seconds: number, sampleRate = SAMPLE_RATE): Sample {
  const length = Math.ceil(seconds * sampleRate);
  return { left: new Float32Array(length), right: new Float32Array(length) };
}

/**
 * Makes all notes of an instrument equally loud. Our ears are better at high
 * notes than at low ones, so low notes need a little more push for that.
 *
 * @param from seconds. Together with `to` it says which part to measure.
 */
export function evenOut({ left, right }: Sample, frequency: number, from: number, to: number): void {
  const start = Math.floor(from * SAMPLE_RATE);
  const end = Math.min(left.length, Math.floor(to * SAMPLE_RATE));
  let energy = 0;
  for (let i = start; i < end; i++) energy += left[i] ** 2 + right[i] ** 2;
  const average = Math.sqrt(energy / (2 * (end - start)));
  const scale = (LOUDNESS * (440 / frequency) ** 0.2) / Math.max(1e-6, average);
  for (let i = 0; i < left.length; i++) {
    left[i] *= scale;
    right[i] *= scale;
  }
}

/**
 * How strongly something rings around one pitch: 1 right at the center, less
 * and less farther away. `width` is counted in octaves.
 */
export function bump(frequency: number, center: number, width: number): number {
  return Math.exp(-((Math.log2(frequency / center) / width) ** 2));
}
