import { bump, emptySample, evenOut, SAMPLE_RATE, type Random, type Sample } from './sample';

/**
 * Many people playing or singing the same note.
 *
 * One perfect tone sounds like a computer. Fourteen players never hit exactly
 * the same pitch, and each hand trembles at its own speed. Added together, those
 * small mistakes are what we hear as warm and big. So we make the mistakes too.
 */
interface Ensemble {
  players: number;
  /**
   * Every tone is a stack of higher, quieter tones (overtones). How loud each
   * one is decides whether we hear a violin or a voice.
   *
   * @param n 1 is the tone itself, 2 is twice its pitch, and so on
   */
  overtone(n: number, frequency: number): number;
  /** How far apart the players are tuned. 100 cents is one piano key. */
  detuneCents: number;
  /** The trembling: how many times per second, and how far. */
  vibrato: { rate: number; cents: number };
  /** Air and bow noise under the tone. */
  breath: number;
  /** 0 is everyone in the middle, 1 is spread from far left to far right. */
  width: number;
}

const strings: Ensemble = {
  players: 14,
  overtone(n, frequency) {
    const pitch = n * frequency;
    // The wooden body of a violin helps some pitches and swallows others.
    const wood =
      1 +
      0.6 * bump(pitch, 290, 0.4) +
      0.5 * bump(pitch, 480, 0.35) -
      0.35 * bump(pitch, 780, 0.35) +
      0.7 * bump(pitch, 2600, 0.5);
    return wood / n / (1 + (pitch / 4200) ** 2);
  },
  detuneCents: 8,
  vibrato: { rate: 5.2, cents: 9 },
  breath: 0.012,
  width: 0.85,
};

const choir: Ensemble = {
  players: 16,
  overtone(n, frequency) {
    const pitch = n * frequency;
    // The shape of an open mouth lifts these four pitches. This is an "ah" that
    // leans toward "oh". Women have slightly smaller mouths than men.
    const size = frequency > 290 ? 1.12 : 1;
    const mouth =
      0.05 +
      bump(pitch, 600 * size, 0.42) +
      0.6 * bump(pitch, 1000 * size, 0.3) +
      0.24 * bump(pitch, 2750 * size, 0.18) +
      0.12 * bump(pitch, 3500 * size, 0.16);
    return mouth / n ** 1.1;
  },
  detuneCents: 9,
  vibrato: { rate: 5.4, cents: 20 },
  breath: 0.03,
  width: 0.95,
};

/** A finger circling the rim of a glass, many times over. Soft and without edges. */
const halo: Ensemble = {
  players: 7,
  overtone: (n) => [1, 0.22, 0.07, 0.03][n - 1] ?? 0,
  detuneCents: 5,
  vibrato: { rate: 0.5, cents: 4 },
  breath: 0.006,
  width: 0.9,
};

/** Low strings, dark and round. They stay near the middle, where bass belongs. */
const basses: Ensemble = {
  players: 5,
  overtone: (n, frequency) => 1 / n ** 1.25 / (1 + ((n * frequency) / 620) ** 2),
  detuneCents: 4,
  vibrato: { rate: 4.2, cents: 4 },
  breath: 0.004,
  width: 0.25,
};

/** Six horns at the far end of the hall. Round, golden, and never loud. */
const horns: Ensemble = {
  players: 6,
  overtone(n, frequency) {
    const pitch = n * frequency;
    return (1 + 0.7 * bump(pitch, 420, 0.5)) / n ** 1.15 / (1 + (pitch / 1250) ** 3);
  },
  detuneCents: 5,
  vibrato: { rate: 4.4, cents: 3 },
  breath: 0.006,
  width: 0.5,
};

export const ENSEMBLES = { strings, choir, halo, basses, horns } as const;

const LOOP_SECONDS = 4.6;
/** The end of the loop melts into its start, so nobody hears it repeat. */
const BLEND_SECONDS = 0.8;
/** One single wave, drawn with this many points. */
const WAVE_POINTS = 2048;
/** Nothing above this pitch. It would come back as a wrong, whistling tone. */
const HIGHEST_OVERTONE = 13000;
/** The pitch of each player is worked out again after this many numbers. */
const STEP = 32;

export function renderEnsemble(
  ensemble: Ensemble,
  frequency: number,
  random: Random = Math.random,
): Sample {
  const sample = emptySample(BLEND_SECONDS + LOOP_SECONDS);
  const wave = drawWave(ensemble, frequency, random);
  for (let player = 0; player < ensemble.players; player++) {
    const place = {
      // From left to right in even steps, so the left is never louder.
      seat: evenly(player, ensemble.players) * ensemble.width,
      // From too low to too high in even steps, so together they are in tune.
      // Counting in threes mixes them: neighbors should not be tuned alike.
      tuning: evenly((player * 3) % ensemble.players, ensemble.players) * ensemble.detuneCents,
    };
    addPlayer(sample, wave, ensemble, frequency, place, random);
  }
  calm(sample);
  evenOut(sample, frequency, 0, BLEND_SECONDS + LOOP_SECONDS);
  addBreath(sample, ensemble.breath, random);
  meltLoop(sample.left);
  meltLoop(sample.right);
  sample.loop = { start: BLEND_SECONDS, end: BLEND_SECONDS + LOOP_SECONDS };
  return sample;
}

/** Spreads numbers evenly from -1 for the first one to 1 for the last one. */
const evenly = (index: number, count: number): number => (index / (count - 1)) * 2 - 1;

/** Adds up all overtones into the shape of one single wave. */
function drawWave(ensemble: Ensemble, frequency: number, random: Random): Float32Array {
  // One extra point, equal to the first, saves a check in the busiest loop.
  const wave = new Float32Array(WAVE_POINTS + 1);
  for (let n = 1; n * frequency < HIGHEST_OVERTONE; n++) {
    const level = ensemble.overtone(n, frequency);
    if (level < 0.0005) continue;
    const start = random() * Math.PI * 2;
    const turn = (n * Math.PI * 2) / WAVE_POINTS;
    for (let i = 0; i < WAVE_POINTS; i++) wave[i] += level * Math.sin(start + i * turn);
  }
  wave[WAVE_POINTS] = wave[0];
  return wave;
}

function addPlayer(
  { left, right }: Sample,
  wave: Float32Array,
  { detuneCents, vibrato }: Ensemble,
  frequency: number,
  { seat, tuning }: { seat: number; tuning: number },
  random: Random,
): void {
  const around = (value: number, spread: number): number => value * (1 + spread * (random() * 2 - 1));
  const angle = ((seat + 1) * Math.PI) / 4;
  const [toLeft, toRight] = [Math.cos(angle), Math.sin(angle)];

  const trembleRate = around(vibrato.rate, 0.12);
  const trembleCents = around(vibrato.cents, 0.35);
  // Nobody holds a pitch perfectly. It wanders, far slower than the trembling.
  const wanderRate = around(0.32, 0.6);
  const wanderCents = around(detuneCents * 0.45, 0.4);
  const [trembleStart, wanderStart] = [random() * 7, random() * 7];

  let position = random() * WAVE_POINTS;
  let advance = 0;
  for (let i = 0; i < left.length; i++) {
    if (i % STEP === 0) {
      const t = (i / SAMPLE_RATE) * Math.PI * 2;
      const cents =
        tuning +
        trembleCents * Math.sin(trembleStart + t * trembleRate) +
        wanderCents * Math.sin(wanderStart + t * wanderRate);
      advance = (frequency * 2 ** (cents / 1200) * WAVE_POINTS) / SAMPLE_RATE;
    }
    const point = Math.floor(position);
    const value = wave[point] + (wave[point + 1] - wave[point]) * (position - point);
    left[i] += value * toLeft;
    right[i] += value * toRight;
    position += advance;
    if (position >= WAVE_POINTS) position -= WAVE_POINTS;
  }
}

/** The loudness is measured in windows of this many seconds. */
const WINDOW_SECONDS = 0.12;
/** 0 changes nothing, 1 makes every moment equally loud. */
const CALMNESS = 0.85;

/**
 * Players who are not quite in tune cancel each other now and then, and the note
 * seems to pump. This turns up the quiet moments and turns down the loud ones.
 */
function calm({ left, right }: Sample): void {
  const size = Math.floor(WINDOW_SECONDS * SAMPLE_RATE);
  const count = Math.ceil(left.length / size);
  const loudness = Array.from({ length: count }, (_, window) => {
    const from = window * size;
    const to = Math.min(left.length, from + size);
    let energy = 0;
    for (let i = from; i < to; i++) energy += left[i] ** 2 + right[i] ** 2;
    return Math.sqrt(energy / (to - from));
  });
  const average = loudness.reduce((sum, value) => sum + value, 0) / count;
  const push = loudness.map((value) => (average / Math.max(value, average * 0.08)) ** CALMNESS);
  for (let i = 0; i < left.length; i++) {
    // In between the middles of two windows, it changes smoothly.
    const place = Math.max(0, Math.min(count - 1.001, i / size - 0.5));
    const window = Math.floor(place);
    const gain = push[window] + (push[window + 1] - push[window]) * (place - window);
    left[i] *= gain;
    right[i] *= gain;
  }
}

function addBreath({ left, right }: Sample, level: number, random: Random): void {
  for (const side of [left, right]) {
    let bright = 0;
    let dark = 0;
    for (let i = 0; i < side.length; i++) {
      // The difference of two soft copies keeps only the airy middle of the noise.
      const noise = random() * 2 - 1;
      bright += (noise - bright) * 0.5;
      dark += (noise - dark) * 0.18;
      side[i] += (bright - dark) * level;
    }
  }
}

function meltLoop(side: Float32Array): void {
  const blend = Math.floor(BLEND_SECONDS * SAMPLE_RATE);
  const from = side.length - blend;
  for (let i = 0; i < blend; i++) {
    const angle = ((i / blend) * Math.PI) / 2;
    side[from + i] = side[from + i] * Math.cos(angle) + side[i] * Math.sin(angle);
  }
}
