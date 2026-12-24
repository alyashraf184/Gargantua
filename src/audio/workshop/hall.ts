import { emptySample, type Random, type Sample } from './sample';

/**
 * The echo pattern of an enormous, soft hall. Clap once in a cathedral and
 * record what comes back: thousands of tiny reflections, fading away. We make
 * them up, and the browser can then place an orchestra inside that hall.
 *
 * In a real hall the bright part of the sound dies first and the warm middle
 * stays longest. So the noise is split into bands, and each fades at its speed.
 */
interface Band {
  /** Pitches up to here belong to this band. */
  upTo: number;
  /** Seconds until it is a thousand times weaker. */
  seconds: number;
  level: number;
}

const BANDS: readonly Band[] = [
  // Only a little of the lowest part, or the music would turn to mud.
  { upTo: 180, seconds: 3.4, level: 0.35 },
  { upTo: 700, seconds: 6.6, level: 0.9 },
  { upTo: 2200, seconds: 6, level: 1 },
  { upTo: 5500, seconds: 3.6, level: 0.8 },
  { upTo: Infinity, seconds: 1.6, level: 0.45 },
];
const HALL_SECONDS = 6;
/** The first reflection needs a moment. That gap is what makes a hall feel big. */
const FIRST_REFLECTION = 0.024;
/** After that the reflections get thicker for a moment before they fade. */
const SWELL_SECONDS = 0.09;

export function renderHall(sampleRate: number, random: Random = Math.random): Sample {
  const hall = emptySample(HALL_SECONDS, sampleRate);
  for (const side of [hall.left, hall.right]) fillWithReflections(side, sampleRate, random);
  return hall;
}

function fillWithReflections(side: Float32Array, sampleRate: number, random: Random): void {
  const first = Math.floor(FIRST_REFLECTION * sampleRate);
  // How quickly each band follows the noise, how it fades, and where both are now.
  const speeds = BANDS.map(({ upTo }) => 1 - Math.exp((-2 * Math.PI * upTo) / sampleRate));
  const fades = BANDS.map(({ seconds }) => Math.exp(-6.9 / (seconds * sampleRate)));
  const followers = BANDS.map(() => 0);
  const levels = BANDS.map(({ level }) => level);

  for (let i = first; i < side.length; i++) {
    const noise = random() * 2 - 1;
    let below = 0;
    let sum = 0;
    for (let band = 0; band < BANDS.length; band++) {
      followers[band] += (noise - followers[band]) * speeds[band];
      sum += (followers[band] - below) * levels[band];
      below = followers[band];
      levels[band] *= fades[band];
    }
    const swell = Math.min(1, 0.25 + (i - first) / (SWELL_SECONDS * sampleRate));
    const end = Math.min(1, (side.length - i) / (0.5 * sampleRate));
    side[i] = sum * swell * end;
  }
}
