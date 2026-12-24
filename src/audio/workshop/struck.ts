import { bump, emptySample, evenOut, SAMPLE_RATE, type Random, type Sample } from './sample';

/**
 * Things that are struck or plucked and then ring out by themselves.
 *
 * A string or a piece of metal shakes in many ways at once. Each way has its own
 * pitch, and each one dies away at its own speed. The high ones go first, so the
 * tone starts bright and becomes round. Add them up and you have the instrument.
 */
interface Ring {
  /** Its pitch, compared with the note: 2 is twice as high. */
  ratio: number;
  level: number;
  /** Seconds until it is down to about a third. */
  decay: number;
  /** -1 is left, 1 is right. */
  pan: number;
}

interface Struck {
  rings(frequency: number, random: Random): Ring[];
  /** Seconds until the tone is fully there. Felt is soft, metal is hard. */
  onset: number;
  /** The short noise of the hammer or the finger. */
  touch: { level: number; muffle: number; seconds: number };
}

const HIGHEST_RING = 12000;

/** A piano with a strip of felt between hammers and strings. Close and intimate. */
const piano: Struck = {
  rings(frequency, random) {
    const rings: Ring[] = [];
    const slowness = 2.3 * (261 / frequency) ** 0.6;
    // Real strings are a little stiff, which pushes high overtones even higher.
    const stiffness = 0.0004 * (frequency / 261) ** 1.4;
    for (let n = 1; n * frequency < 6500 && n < 26; n++) {
      const ratio = n * Math.sqrt(1 + stiffness * n * n);
      const soft = Math.exp(-0.4 * (n - 1) * (frequency / 261) ** 0.35);
      const level = soft * (0.35 + Math.abs(Math.sin(Math.PI * n * 0.115)));
      const decay = slowness / (1 + 0.32 * (n - 1));
      const pan = (random() * 2 - 1) * 0.45;
      // Each key hits several strings. They start together and drift apart, so
      // the tone first falls quickly and then keeps singing for a long time.
      rings.push({ ratio, level: level * 0.7, decay: decay * 0.7, pan });
      rings.push({ ratio: ratio * 1.0006, level: level * 0.36, decay: decay * 2, pan: -pan });
    }
    return rings;
  },
  onset: 0.006,
  touch: { level: 0.5, muffle: 0.045, seconds: 0.03 },
};

const harp: Struck = {
  rings(frequency, random) {
    const rings: Ring[] = [];
    const slowness = 1.25 * (261 / frequency) ** 0.5;
    for (let n = 1; n * frequency < 9000 && n < 30; n++) {
      // A string plucked at this spot cannot shake in every way.
      const pluck = Math.abs(Math.sin(Math.PI * n * 0.23));
      const level = (0.15 + pluck) / n ** 1.25 / (1 + ((n * frequency) / 3600) ** 2);
      const pan = (random() * 2 - 1) * 0.5;
      rings.push({ ratio: n, level, decay: slowness / (1 + 0.45 * (n - 1)), pan });
    }
    return rings;
  },
  onset: 0.0015,
  touch: { level: 0.25, muffle: 0.2, seconds: 0.012 },
};

/** A small wooden box with metal tongues, plucked with the thumbs. */
const kalimba: Struck = {
  rings(frequency) {
    const slowness = 0.85 * (440 / frequency) ** 0.5;
    return [
      { ratio: 1, level: 1, decay: slowness, pan: -0.1 },
      { ratio: 1.0015, level: 0.3, decay: slowness * 1.3, pan: 0.5 },
      { ratio: 2, level: 0.09, decay: slowness * 0.5, pan: 0.2 },
      { ratio: 3.01, level: 0.03, decay: slowness * 0.3, pan: -0.3 },
      { ratio: 5.95, level: 0.09, decay: 0.06, pan: 0 },
    ];
  },
  onset: 0.002,
  touch: { level: 0.9, muffle: 0.16, seconds: 0.016 },
};

/** Small bells of glass. Two almost equal tones drift past each other: a shimmer. */
const bells: Struck = {
  rings(frequency) {
    const slowness = 2.4 * (880 / frequency) ** 0.45;
    const beating = 0.55 / frequency;
    return [
      { ratio: 1, level: 0.6, decay: slowness, pan: -0.6 },
      { ratio: 1 + beating, level: 0.5, decay: slowness * 0.9, pan: 0.6 },
      { ratio: 2, level: 0.2, decay: slowness * 0.45, pan: 0.3 },
      { ratio: 2.76, level: 0.08, decay: 0.28, pan: -0.2 },
      { ratio: 4, level: 0.05, decay: slowness * 0.2, pan: -0.4 },
      { ratio: 5.4, level: 0.05, decay: 0.09, pan: 0.2 },
    ];
  },
  onset: 0.002,
  touch: { level: 0.08, muffle: 0.6, seconds: 0.004 },
};

/**
 * A singing bowl made of bronze. Its two halves shake against each other, so the
 * tone slowly throbs. It rings for a very long time.
 */
const bowls: Struck = {
  rings(frequency) {
    const slowness = 3.4 * (330 / frequency) ** 0.3;
    const throb = 0.9 / frequency;
    return [
      { ratio: 1, level: 0.62, decay: slowness, pan: -0.45 },
      { ratio: 1 + throb, level: 0.46, decay: slowness * 0.95, pan: 0.45 },
      { ratio: 2, level: 0.2, decay: slowness * 0.6, pan: 0.5 },
      { ratio: 2 + throb * 1.7, level: 0.15, decay: slowness * 0.55, pan: -0.5 },
      { ratio: 2.997, level: 0.1, decay: slowness * 0.36, pan: 0.15 },
      { ratio: 4.02, level: 0.05, decay: slowness * 0.2, pan: -0.2 },
      { ratio: 5.37, level: 0.045, decay: 0.3, pan: 0.3 },
    ];
  },
  // The stick has a head of soft wool.
  onset: 0.014,
  touch: { level: 0.14, muffle: 0.03, seconds: 0.03 },
};

export const STRUCK = { piano, harp, kalimba, bells, bowls } as const;

/** After this many decays a tone is down to less than a hundredth. */
const DECAYS_UNTIL_GONE = 5;
const LONGEST_SECONDS = 6.5;
/** The loudness is measured over the first moment, when the note is struck. */
const MEASURE_SECONDS = 0.5;

export function renderStruck(
  struck: Struck,
  frequency: number,
  random: Random = Math.random,
): Sample {
  const rings = struck.rings(frequency, random).filter(({ ratio }) => ratio * frequency < HIGHEST_RING);
  const longest = Math.max(...rings.map(({ decay }) => decay));
  const seconds = Math.min(LONGEST_SECONDS, longest * DECAYS_UNTIL_GONE);
  const sample = emptySample(seconds);
  for (const ring of rings) addRing(sample, ring, frequency, random);
  shapeEdges(sample, struck.onset);
  evenOut(sample, frequency, 0, MEASURE_SECONDS);
  addTouch(sample, struck.touch, bump(frequency, 440, 2.5), random);
  return sample;
}

/**
 * Two multiplications and one subtraction give the next number of a dying wave.
 * That is far quicker than asking for a sine 32000 times a second.
 */
function addRing({ left, right }: Sample, ring: Ring, frequency: number, random: Random): void {
  const turn = (2 * Math.PI * ring.ratio * frequency) / SAMPLE_RATE;
  const fade = Math.exp(-1 / (ring.decay * SAMPLE_RATE));
  const a = 2 * fade * Math.cos(turn);
  const b = fade * fade;
  const start = random() * Math.PI * 2;
  let last = Math.sin(start - turn) / fade;
  let now = Math.sin(start);

  const angle = ((ring.pan + 1) * Math.PI) / 4;
  const toLeft = ring.level * Math.cos(angle);
  const toRight = ring.level * Math.sin(angle);
  const length = Math.min(left.length, Math.ceil(ring.decay * 9 * SAMPLE_RATE));
  for (let i = 0; i < length; i++) {
    left[i] += now * toLeft;
    right[i] += now * toRight;
    const next = a * now - b * last;
    last = now;
    now = next;
  }
}

/** A soft beginning and a soft end, so neither of them clicks. */
function shapeEdges({ left, right }: Sample, onset: number): void {
  const rise = Math.ceil(onset * 3 * SAMPLE_RATE);
  const fall = Math.floor(0.3 * SAMPLE_RATE);
  for (const side of [left, right]) {
    for (let i = 0; i < rise; i++) side[i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / rise);
    for (let i = 0; i < fall; i++) side[side.length - 1 - i] *= i / fall;
  }
}

function addTouch(
  { left, right }: Sample,
  { level, muffle, seconds }: Struck['touch'],
  presence: number,
  random: Random,
): void {
  let soft = 0;
  const length = Math.min(left.length, Math.ceil(seconds * 8 * SAMPLE_RATE));
  for (let i = 0; i < length; i++) {
    soft += (random() * 2 - 1 - soft) * muffle;
    const rise = Math.min(1, i / 40);
    const value = soft * level * presence * rise * Math.exp(-i / (seconds * SAMPLE_RATE));
    left[i] += value;
    right[i] += value;
  }
}
