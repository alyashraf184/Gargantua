import type { Recipe } from './effectRecipes';
import { GROUND_CONTACT } from './footsteps';
import type { AdventureSound } from './gameAudio';
import { bubble, choir, glass, kalimba, pad, starlight, thump } from './instruments';
import { stepOf } from './music/ladder';
import { between, frequencyOf, frequencyOfKey, type Note } from './noteMath';
import { TUNES } from './tunes';

/** Gates and bounces climb the same ladder as the shards, but one octave lower. */
const OCTAVE = 12;

/** Everything you hear while something is after you, and when you made it. */
export const ADVENTURE_RECIPES: Readonly<Record<AdventureSound, Recipe>> = {
  /** A knock against the suit. Clear, but never like real pain. */
  hurt(begin) {
    const voice = begin({ wet: 0.15 });
    thump(voice, { frequency: between(135, 150), gain: 1 }, 0.3);
    voice.hiss({
      color: 'white',
      filter: { type: 'bandpass', frequency: 1900, q: 1.1, glideTo: 480 },
      gain: 0.8,
      envelope: { attack: 0.002, release: 0.16 },
    });
    const envelope = { attack: 0.005, release: 0.3 };
    voice.tone({ type: 'triangle', frequency: 392, glideTo: 185, gain: 0.45, envelope });
  },

  /** The suit gives up. Three notes sink, and a warm chord catches you. */
  down(begin) {
    const fall = begin({ dry: 0.8, wet: 0.5, echo: 0.25 });
    for (const [note, delay] of [['A4', 0], ['F4', 0.28], ['D4', 0.62]] as const) {
      kalimba(fall, { frequency: frequencyOf(note), gain: 0.55, delay });
    }
    const envelope = { attack: 0.35, hold: 0.3, release: 1.8 };
    fall.tone({ frequency: 196, glideTo: 73, gain: 0.5, envelope });
    pad(begin({ dry: 0.7, wet: 0.5 }), {
      notes: ['D3', 'F3', 'A3'],
      gain: 0.6,
      brightness: 520,
      envelope: { attack: 0.6, hold: 0.4, release: 2 },
      delay: 0.5,
    });
  },

  pulse(begin) {
    const voice = begin({ dry: 0.9, wet: 0.45 });
    voice.hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: 300, q: 1.1, glideTo: 3000 },
      gain: 1.5,
      envelope: { attack: 0.03, release: 0.42 },
    });
    const envelope = { attack: 0.012, release: 0.38 };
    voice.tone({ frequency: 130, glideTo: 520, gain: 0.6, envelope });
    thump(voice, { frequency: 92, gain: 0.7 }, 0.32);
    glass(voice, { frequency: frequencyOf('A5'), gain: 0.25, delay: 0.05 }, 1.2);
  },

  /** Little stars around somebody's head. */
  stun(begin) {
    const voice = begin({ dry: 0.8, wet: 0.4 });
    for (const [note, delay] of [['E6', 0], ['C6', 0.09], ['E6', 0.18], ['B5', 0.27], ['G5', 0.38]] as const) {
      starlight(voice, { frequency: frequencyOf(note), gain: 0.4, delay }, { attack: 0.01, release: 0.22 });
    }
  },

  /** An empty click: the battery has nothing left to give. */
  'too-tired'(begin) {
    const voice = begin({ wet: 0.08 });
    for (const delay of [0, 0.11]) {
      const envelope = { attack: 0.003, release: 0.08 };
      voice.tone({ type: 'triangle', frequency: 175, glideTo: 120, gain: 0.6, envelope, delay });
    }
  },

  /** Shards picked up quickly one after the other climb up the ladder. */
  shard(begin, { strength, ladder }) {
    const voice = begin({ dry: 0.8, wet: 0.45, echo: 0.2 });
    glass(voice, { frequency: frequencyOfKey(stepOf(ladder, strength)), gain: 0.5 }, 0.9);
    glass(voice, { frequency: frequencyOfKey(stepOf(ladder, strength, 1)), gain: 0.45, delay: 0.07 }, 1.6);
  },

  /** A sleepy "hm?", and then a small, happy "oh!" */
  'wishling-wakes'(begin) {
    const voice = begin({ dry: 0.75, wet: 0.4 });
    const mouth = voice.filter({ type: 'bandpass', frequency: 900, q: 0.8 });
    const yawn = { attack: 0.12, hold: 0.06, release: 0.3 };
    voice.tone({ type: 'triangle', frequency: 410, glideTo: 290, gain: 0.5, envelope: yawn, into: mouth });
    voice.tone({ type: 'triangle', frequency: 420, glideTo: 690, gain: 0.6, envelope: { attack: 0.03, hold: 0.05, release: 0.16 }, delay: 0.62, into: mouth });
    voice.hiss({ color: 'pink', filter: { type: 'bandpass', frequency: 1700, q: 0.8 }, gain: 0.16, envelope: { attack: 0.02, release: 0.14 }, delay: 0.34 });
  },

  /** One very long breath in. Everybody knows what comes after that. */
  'wishling-warning'(begin) {
    const voice = begin({ dry: 0.9, wet: 0.25 });
    const envelope = { attack: 1.15, hold: 0.05, release: 0.14 };
    voice.hiss({ color: 'pink', filter: { type: 'bandpass', frequency: 380, q: 1.1, glideTo: 1900 }, gain: 0.9, envelope });
    const hum = voice.tone({ type: 'triangle', frequency: 190, glideTo: 560, gain: 0.3, envelope });
    voice.sway(hum.pitch, 18, 0.07);
  },

  /** Achoo! */
  'wishling-burst'(begin) {
    const voice = begin({ dry: 0.95, wet: 0.35 });
    thump(voice, { frequency: 190, gain: 0.7 }, 0.14);
    voice.hiss({ color: 'white', filter: { type: 'bandpass', frequency: 2900, q: 0.6, glideTo: 700 }, gain: 0.9, envelope: { attack: 0.004, release: 0.34 } });
    voice.tone({ type: 'triangle', frequency: 760, glideTo: 250, gain: 0.4, envelope: { attack: 0.006, release: 0.22 } });
  },

  /** Like blowing on a dandelion, with a few small bells in the wind. */
  seeds(begin, { strength, ladder }) {
    const air = begin({ dry: 0.7, wet: 0.6 });
    air.hiss({ color: 'pink', filter: { type: 'bandpass', frequency: 700, q: 0.6, glideTo: 3400 }, gain: 0.5, envelope: { attack: 0.12, hold: 0.15, release: 1.1 } });
    const bells = begin({ dry: 0.55, wet: 0.7, echo: 0.25 });
    for (let i = 0; i < 5; i++) {
      glass(bells, { frequency: frequencyOfKey(stepOf(ladder, Math.min(1, strength * 0.5 + i * 0.13))), gain: 0.34 - i * 0.03, delay: 0.06 + i * 0.1 }, 1.3);
    }
  },

  /** Wings that whir faster and faster. */
  'moth-warning'(begin) {
    const voice = begin({ dry: 0.8, wet: 0.35 });
    const envelope = { attack: 0.45, release: 0.25 };
    const whir = voice.tone({ type: 'triangle', frequency: 420, glideTo: 940, gain: 0.4, envelope });
    voice.sway(whir.pitch, 60, 0.045);
    voice.hiss({
      color: 'white',
      filter: { type: 'bandpass', frequency: 2600, q: 3, glideTo: 4600 },
      gain: 0.3,
      envelope,
    });
  },

  /** Claws on ice: it takes a run-up. */
  'skater-warning'(begin) {
    const voice = begin({ dry: 0.9, wet: 0.2 });
    for (let i = 0; i < 6; i++) {
      voice.hiss({
        color: 'white',
        filter: { type: 'bandpass', frequency: 1500 + i * 260, q: 2.4, glideTo: 900 + i * 200 },
        gain: 0.5 + i * 0.07,
        envelope: { attack: 0.02, release: 0.09 },
        delay: i * 0.125,
      });
    }
    const envelope = { attack: 0.6, release: 0.2 };
    voice.tone({ type: 'triangle', frequency: 210, glideTo: 520, gain: 0.3, envelope });
  },

  /** Thick bubbles rise, faster and faster. */
  'leaper-warning'(begin) {
    const voice = begin({ dry: 0.9, wet: 0.25 });
    for (let i = 0; i < 7; i++) {
      const delay = 0.62 * (1 - (1 - i / 7) ** 1.5);
      bubble(voice, { frequency: 150 + i * 42, gain: 0.7, delay });
    }
    voice.hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: 500, q: 1.4, glideTo: 1500 },
      gain: 0.5,
      envelope: { attack: 0.6, release: 0.15 },
    });
  },

  /** It pulls in its legs and hums with joy. */
  'tumbler-warning'(begin) {
    const voice = begin({ dry: 0.85, wet: 0.3 });
    for (const [frequency, delay] of [[262, 0], [330, 0.1], [415, 0.2], [523, 0.3]] as const) {
      const envelope = { attack: 0.02, hold: 0.03, release: 0.12 };
      const hum = voice.tone({ type: 'triangle', frequency, glideTo: frequency * 1.12, gain: 0.5, envelope, delay });
      voice.sway(hum.pitch, 34, 0.03);
    }
    thump(voice, { frequency: 120, gain: 0.5, delay: 0.46 }, 0.16);
  },

  /** Something wakes up in a hole: a low growl that opens its mouth. */
  'eel-warning'(begin) {
    const voice = begin({ dry: 0.85, wet: 0.4 });
    const envelope = { attack: 0.42, release: 0.22 };
    const growl = voice.tone({ type: 'sawtooth', frequency: 88, glideTo: 196, gain: 0.3, envelope });
    voice.sway(growl.pitch, 9, 0.07);
    voice.tone({ type: 'triangle', frequency: 176, glideTo: 392, gain: 0.4, envelope });
    for (let i = 0; i < 5; i++) {
      bubble(voice, { frequency: 210 + i * 70, gain: 0.5, delay: 0.5 * (1 - (1 - i / 5) ** 1.5) });
    }
  },

  /** All the ice behind you freezes at once. Swim! */
  'frost-warning'(begin) {
    const voice = begin({ dry: 0.85, wet: 0.5 });
    for (let i = 0; i < 9; i++) {
      voice.hiss({
        color: 'white',
        filter: { type: 'bandpass', frequency: 1300 + i * 330, q: 2.6 },
        gain: 0.55 + i * 0.05,
        envelope: { attack: 0.002, release: 0.07 },
        delay: 1.1 * (1 - (1 - i / 9) ** 1.7),
      });
    }
    for (const [note, delay] of [['D6', 0.1], ['C#6', 0.45], ['D6', 0.75], ['F6', 1]] as const) {
      glass(voice, { frequency: frequencyOf(note), gain: 0.34, delay }, 0.9);
    }
  },

  /** In or out of the water. A jump from high above makes much more of it. */
  splash(begin, { strength }) {
    const voice = begin({ dry: 0.95, wet: 0.25 });
    const weight = 0.3 + 0.7 * strength;
    voice.hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: 1500, q: 0.6, glideTo: 520 },
      gain: 1.7 * weight,
      envelope: { attack: 0.008, release: 0.16 + 0.34 * weight },
    });
    thump(voice, { frequency: 118, gain: 0.6 * weight }, 0.2);
    const drops = Math.round(2 + 5 * weight);
    for (let i = 0; i < drops; i++) {
      bubble(voice, { frequency: between(420, 980), gain: 0.4 * weight, delay: between(0.08, 0.5) });
    }
  },

  /** Arms push the water back. */
  stroke(begin) {
    const voice = begin({ dry: 0.9, wet: 0.2 });
    voice.hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: between(300, 360), q: 1, glideTo: 640 },
      gain: 0.9,
      envelope: { attack: 0.12, release: 0.3 },
    });
    bubble(voice, { frequency: between(300, 520), gain: 0.16, delay: 0.12 });
  },

  /** Air! One long breath in, and a sigh. */
  breath(begin) {
    const voice = begin({ dry: 1, wet: 0.12 });
    voice.hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: 900, q: 1.3, glideTo: 2300 },
      gain: 0.9,
      envelope: { attack: 0.4, release: 0.12 },
    });
    voice.hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: 1300, q: 1.1, glideTo: 560 },
      gain: 0.55,
      envelope: { attack: 0.1, release: 0.5 },
      delay: 0.62,
    });
  },

  /** The deep horn of a lighthouse that is awake again. */
  lighthouse(begin) {
    const voice = begin({ dry: 0.7, wet: 0.7 });
    const envelope = { attack: 0.18, hold: 1.3, release: 1.4 };
    const muffle = voice.filter({ type: 'lowpass', frequency: 620 });
    for (const [note, gain] of [['D2', 0.5], ['A2', 0.4], ['D3', 0.3]] as const) {
      voice.tone({ type: 'sawtooth', frequency: frequencyOf(note), gain, envelope, delay: 0.5, into: muffle });
    }
  },

  /** Air that is sucked in from far away, and a flute without anybody who plays it. */
  'gust-warning'(begin) {
    const voice = begin({ dry: 0.8, wet: 0.5 });
    const envelope = { attack: 2.2, hold: 0.3, release: 0.8 };
    voice.hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: 260, q: 1.6, glideTo: 1250 },
      gain: 1.1,
      envelope,
    });
    for (const [note, delay] of [['B4', 0.1], ['D5', 0.8], ['F#5', 1.5]] as const) {
      starlight(voice, { frequency: frequencyOf(note), gain: 0.42, delay }, { attack: 0.25, release: 0.7 });
    }
  },

  /** Here it comes. Jump! */
  gust(begin) {
    const voice = begin({ dry: 0.95, wet: 0.4 });
    voice.hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: 420, q: 0.7, glideTo: 1500 },
      gain: 1.9,
      envelope: { attack: 0.22, hold: 2.6, release: 1.9 },
    });
    voice.hiss({
      color: 'brown',
      filter: { type: 'lowpass', frequency: 240 },
      gain: 1.1,
      envelope: { attack: 0.3, hold: 2.4, release: 1.9 },
    });
  },

  /** The wind takes a deep breath, and more and more small bells ring in it. */
  'glass-warning'(begin) {
    const voice = begin({ dry: 0.8, wet: 0.5 });
    voice.hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: 420, q: 1.4, glideTo: 2100 },
      gain: 0.95,
      envelope: { attack: 2.4, hold: 0.4, release: 0.8 },
    });
    const notes: readonly Note[] = ['F#6', 'D6', 'A6', 'E6', 'B6', 'F#6', 'A6', 'D7', 'B6', 'E7'];
    notes.forEach((note, i) => {
      // The pauses between them get shorter.
      const delay = 3 * (1 - (1 - i / notes.length) ** 1.6);
      glass(voice, { frequency: frequencyOf(note), gain: 0.1 + 0.022 * i, delay }, 0.45);
    });
  },

  /** Here it is: a strong wind that is full of sand. */
  'glass-storm'(begin) {
    const voice = begin({ dry: 0.95, wet: 0.4 });
    voice.hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: 700, q: 0.6, glideTo: 1700 },
      gain: 1.35,
      envelope: { attack: 0.35, hold: 3.6, release: 2.4 },
    });
    voice.hiss({
      color: 'white',
      filter: { type: 'bandpass', frequency: 5200, q: 2.4, glideTo: 6400 },
      gain: 0.42,
      envelope: { attack: 0.5, hold: 3.4, release: 2.2 },
    });
  },

  /** One swarm of splinters shoots by. */
  'glass-flies'(begin) {
    const voice = begin({ dry: 0.95, wet: 0.3 });
    voice.hiss({
      color: 'white',
      filter: { type: 'bandpass', frequency: 3600, q: 1.1, glideTo: 1200 },
      gain: 1.5,
      envelope: { attack: 0.03, release: 0.32 },
    });
    for (let i = 0; i < 5; i++) {
      glass(voice, { frequency: between(2300, 4300), gain: 0.2, delay: i * between(0.03, 0.06) }, 0.22);
    }
  },

  /** Three cold pings far away, each one a little closer. Something has seen you. */
  'comet-warning'(begin) {
    const voice = begin({ dry: 0.7, wet: 0.5, echo: 0.25 });
    for (const [note, delay, gain] of [['A6', 0, 0.44], ['E6', 0.2, 0.56], ['C6', 0.4, 0.72]] as const) {
      glass(voice, { frequency: frequencyOf(note), gain, delay }, 0.7);
    }
    voice.hiss({
      color: 'white',
      filter: { type: 'bandpass', frequency: 5200, q: 2.6, glideTo: 2400 },
      gain: 0.4,
      envelope: { attack: 0.55, release: 0.35 },
    });
  },

  /** A pulse tickles a space jelly: bubbles that laugh. */
  'jelly-happy'(begin) {
    const voice = begin({ dry: 0.85, wet: 0.4, echo: 0.15 });
    for (const [frequency, delay] of [[330, 0], [415, 0.08], [494, 0.16], [415, 0.27], [659, 0.36]] as const) {
      bubble(voice, { frequency, gain: 0.6, delay });
    }
    kalimba(voice, { frequency: frequencyOf('E5'), gain: 0.3, delay: 0.16 });
    kalimba(voice, { frequency: frequencyOf('B5'), gain: 0.28, delay: 0.36 });
  },

  /** Thin ice or crust gives way under your boots. */
  crack(begin) {
    const voice = begin({ dry: 0.9, wet: 0.25 });
    for (const [delay, frequency] of [[0, 2600], [0.05, 3400], [0.16, 2100], [0.21, 3900]] as const) {
      voice.hiss({
        color: 'white',
        filter: { type: 'bandpass', frequency: frequency * between(0.9, 1.1), q: 3 },
        gain: 1.7,
        envelope: { attack: 0.001, release: 0.05 },
        delay,
      });
    }
    glass(voice, { frequency: frequencyOf('E6'), gain: 0.3, delay: 0.05 }, 0.35);
  },

  break(begin, { ground }) {
    const voice = begin({ dry: 0.9, wet: 0.35 });
    voice.hiss({
      color: 'white',
      filter: { type: 'bandpass', frequency: 3000, q: 0.8, glideTo: 700 },
      gain: 1,
      envelope: { attack: 0.002, release: 0.3 },
    });
    thump(voice, { frequency: 110, gain: 0.6 }, 0.25);
    GROUND_CONTACT[ground](voice, 0.5);
    for (const [note, delay] of [['B5', 0.05], ['G5', 0.13], ['E5', 0.24], ['C5', 0.38]] as const) {
      glass(voice, { frequency: frequencyOf(note), gain: 0.2, delay }, 0.4);
    }
  },

  'geyser-bubbles'(begin, { strength }) {
    const voice = begin({ dry: 0.9, wet: 0.3 });
    for (let i = 0; i < 10; i++) {
      const delay = 1.25 * (1 - (1 - i / 10) ** 1.4);
      bubble(voice, { frequency: 190 + i * 30 + between(-20, 20), gain: 0.65 * (0.3 + 0.7 * strength), delay });
    }
  },

  'geyser-spray'(begin, { strength }) {
    begin({ dry: 0.9, wet: 0.4 }).hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: 420, q: 0.7, glideTo: 1900 },
      gain: 1.5 * (0.25 + 0.75 * strength),
      envelope: { attack: 0.09, hold: 0.75, release: 0.7 },
    });
  },

  /** Up you go! */
  lift(begin) {
    const voice = begin({ dry: 0.8, wet: 0.45, echo: 0.2 });
    const envelope = { attack: 0.08, hold: 0.1, release: 0.6 };
    voice.tone({ type: 'triangle', frequency: 196, glideTo: 784, gain: 0.45, envelope });
    for (const [note, delay] of [['G4', 0], ['B4', 0.09], ['D5', 0.18], ['G5', 0.27]] as const) {
      kalimba(voice, { frequency: frequencyOf(note), gain: 0.35, delay });
    }
  },

  /** Something very big opens its eyes. */
  'guardian-wakes'(begin) {
    const growl = begin({ dry: 1, wet: 0.5 });
    const envelope = { attack: 0.7, hold: 0.5, release: 0.9 };
    const low = growl.tone({ type: 'sawtooth', frequency: 46, glideTo: 82, gain: 0.35, envelope });
    growl.sway(low.pitch, 24, 0.05);
    growl.tone({ frequency: 92, glideTo: 164, gain: 0.5, envelope });
    growl.hiss({
      color: 'brown',
      filter: { type: 'lowpass', frequency: 160, glideTo: 380 },
      gain: 1.3,
      envelope,
    });
    for (let i = 0; i < 4; i++) bubble(growl, { frequency: between(50, 80), gain: 0.4, delay: 0.2 + i * 0.4 });
  },

  /** A short growl: it is about to move. */
  'guardian-warning'(begin) {
    const voice = begin({ dry: 1, wet: 0.35 });
    const envelope = { attack: 0.1, hold: 0.2, release: 0.35 };
    const growl = voice.tone({ type: 'sawtooth', frequency: 68, glideTo: 104, gain: 0.4, envelope });
    voice.sway(growl.pitch, 30, 0.07);
    voice.tone({ type: 'triangle', frequency: 136, glideTo: 208, gain: 0.5, envelope });
    thump(voice, { frequency: 70, gain: 0.6, delay: 0.05 }, 0.3);
  },

  'guardian-roars'(begin) {
    const voice = begin({ dry: 1, wet: 0.6, echo: 0.15 });
    const envelope = { attack: 0.16, hold: 0.75, release: 0.8 };
    for (const [frequency, gain] of [[98, 0.42], [147, 0.3], [207, 0.2]] as const) {
      const tone = voice.tone({ type: 'sawtooth', frequency, glideTo: frequency * 0.62, gain, envelope });
      voice.sway(tone.pitch, 27, 0.06);
    }
    voice.hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: 620, q: 0.8, glideTo: 260 },
      gain: 1.3,
      envelope,
    });
  },

  /** It shakes its head and wonders why it was so angry. */
  'guardian-calmer'(begin) {
    const voice = begin({ dry: 0.8, wet: 0.5 });
    const envelope = { attack: 0.08, hold: 0.08, release: 0.4 };
    for (const [from, to, delay] of [[196, 294, 0], [247, 196, 0.42]] as const) {
      voice.tone({ type: 'triangle', frequency: from, glideTo: to, gain: 0.6, envelope, delay });
    }
    glass(voice, { frequency: frequencyOf('G5'), gain: 0.3, delay: 0.1 }, 1.2);
    glass(voice, { frequency: frequencyOf('B5'), gain: 0.25, delay: 0.5 }, 1.4);
  },

  /** It sings, deep and slow like a whale. */
  'guardian-calm'(begin) {
    const song = begin({ dry: 0.8, wet: 0.7, echo: 0.2 });
    const envelope = { attack: 0.35, hold: 0.35, release: 0.9 };
    for (const [from, to, delay] of [[147, 220, 0], [220, 196, 1], [196, 294, 2]] as const) {
      const note = song.tone({ frequency: from, glideTo: to, gain: 0.7, envelope, delay });
      song.sway(note.pitch, 5, 0.012);
      song.tone({ type: 'triangle', frequency: from / 2, glideTo: to / 2, gain: 0.4, envelope, delay });
    }
    choir(begin({ dry: 0.4, wet: 0.7 }), ['D4', 'G4', 'B4'], 0.35, { attack: 1.2, hold: 1, release: 1.8 });
  },

  /** A rock went by, only a hair away. */
  'near-miss'(begin) {
    begin({ dry: 0.9, wet: 0.25 }).hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: 700, q: 1.6, glideTo: 2400 },
      gain: 1.2,
      envelope: { attack: 0.07, release: 0.24 },
    });
  },

  /** Through the gate! Every one on the way sounds a step higher than the one before. */
  gate(begin, { strength, ladder }) {
    const voice = begin({ dry: 0.8, wet: 0.45, echo: 0.15 });
    kalimba(voice, { frequency: frequencyOfKey(stepOf(ladder, strength) - OCTAVE), gain: 0.55 });
  },

  /** Something jumps or dives past you. */
  swoosh(begin) {
    begin({ dry: 0.9, wet: 0.2 }).hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: 1500, q: 1.2, glideTo: 320 },
      gain: 1.6,
      envelope: { attack: 0.05, release: 0.32 },
    });
  },

  /** Two calm notes, three times. It wants to wake you up, not to frighten you. */
  siren(begin) {
    const voice = begin({ dry: 0.8, wet: 0.35 });
    const envelope = { attack: 0.04, hold: 0.16, release: 0.22 };
    for (let i = 0; i < 3; i++) {
      for (const [note, late] of [['D5', 0], ['A4', 0.3]] as const) {
        const delay = i * 0.72 + late;
        voice.tone({ frequency: frequencyOf(note), gain: 0.5, envelope, delay });
        voice.tone({ type: 'triangle', frequency: frequencyOf(note) * 2, gain: 0.12, envelope, delay });
      }
    }
  },

  /** A wall of light arrives. */
  flare(begin) {
    const wave = begin({ dry: 0.9, wet: 0.5 });
    const envelope = { attack: 0.5, hold: 1, release: 2.2 };
    wave.hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: 260, q: 0.6, glideTo: 2400 },
      gain: 1.9,
      envelope,
    });
    wave.tone({ type: 'triangle', frequency: 65.4, glideTo: 98, gain: 0.7, envelope });
    choir(begin({ dry: 0.5, wet: 0.7 }), ['D4', 'G4', 'A4'], 0.6, envelope);
  },

  /** Stones break loose somewhere above. */
  rumble(begin) {
    const voice = begin({ dry: 1, wet: 0.3 });
    voice.hiss({
      color: 'brown',
      filter: { type: 'lowpass', frequency: 190 },
      gain: 1.6,
      envelope: { attack: 0.5, hold: 0.9, release: 1.7 },
    });
    for (let i = 0; i < 5; i++) {
      bubble(voice, { frequency: between(55, 95), gain: 0.4, delay: between(0.2, 1.8) });
    }
  },

  /** A mountain opens: one deep blow, a long roar, and sparks that rain down. */
  eruption(begin) {
    const voice = begin({ dry: 1, wet: 0.45, echo: 0.15 });
    thump(voice, { frequency: 58, gain: 1.5 }, 1.1);
    voice.hiss({
      color: 'brown',
      filter: { type: 'lowpass', frequency: 900, glideTo: 140 },
      gain: 1.9,
      envelope: { attack: 0.03, hold: 0.5, release: 2.6 },
    });
    voice.hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: 1500, q: 0.7, glideTo: 420 },
      gain: 0.34,
      envelope: { attack: 0.05, hold: 0.2, release: 1.6 },
    });
    for (let i = 0; i < 9; i++) {
      bubble(voice, { frequency: between(240, 620), gain: between(0.08, 0.2), delay: 0.25 + i * 0.2 });
    }
  },

  impact(begin, { ground, strength }) {
    const voice = begin({ wet: 0.25 });
    const weight = 0.35 + 0.65 * strength;
    thump(voice, { frequency: between(66, 78), gain: 1.1 * weight }, 0.5);
    GROUND_CONTACT[ground](voice, weight);
    voice.hiss({
      color: 'brown',
      filter: { type: 'lowpass', frequency: 420, glideTo: 120 },
      gain: 1.6 * weight,
      envelope: { attack: 0.004, release: 0.45 },
    });
  },

  /** A power cell clicks into the backpack. */
  item(begin) {
    const voice = begin({ dry: 0.8, wet: 0.35, echo: 0.2 });
    const envelope = { attack: 0.01, hold: 0.04, release: 0.3 };
    voice.tone({ type: 'triangle', frequency: 220, glideTo: 880, gain: 0.35, envelope });
    kalimba(voice, { frequency: frequencyOf('G5'), gain: 0.5, delay: 0.1 });
    kalimba(voice, { frequency: frequencyOf('D6'), gain: 0.5, delay: 0.2 });
  },

  /** Somebody presses the button of an old radio. */
  radio(begin) {
    const voice = begin({ dry: 0.8, wet: 0.1 });
    voice.hiss({
      color: 'white',
      filter: { type: 'bandpass', frequency: 2100, q: 2.2 },
      gain: 0.5,
      envelope: { attack: 0.004, hold: 0.05, release: 0.06 },
    });
    for (const [frequency, delay] of [[988, 0.1], [1319, 0.18]] as const) {
      voice.tone({ frequency, gain: 0.22, envelope: { attack: 0.006, hold: 0.03, release: 0.05 }, delay });
    }
  },

  'mission-step'(begin, { ground }) {
    const voice = begin({ dry: 0.8, wet: 0.5, echo: 0.25 });
    for (const [note, delay] of TUNES[ground].step) {
      kalimba(voice, { frequency: frequencyOf(note), gain: 0.5, delay });
    }
    glass(voice, { frequency: frequencyOf('A5'), gain: 0.3, delay: 0.4 }, 2.2);
  },

  'mission-done'(begin, { ground }) {
    const { victory, victoryChords } = TUNES[ground];
    const [first, home] = victoryChords;
    const melody = begin({ dry: 0.8, wet: 0.5, echo: 0.3 });
    for (const [note, delay] of victory) {
      kalimba(melody, { frequency: frequencyOf(note), gain: 0.55, delay });
      glass(melody, { frequency: frequencyOf(note), gain: 0.2, delay }, 1.8);
    }
    const chords = begin({ dry: 0.7, wet: 0.5 });
    const swell = { attack: 0.2, hold: 0.25, release: 0.9 };
    pad(chords, { notes: first, gain: 0.6, brightness: 1100, envelope: swell });
    const rest = { attack: 0.3, hold: 0.9, release: 2.6 };
    pad(chords, { notes: home, gain: 0.8, brightness: 1400, envelope: rest, delay: 0.54 });
    choir(begin({ dry: 0.4, wet: 0.7 }), ['D4', 'A4'], 0.4, { attack: 0.8, hold: 0.8, release: 2.4 });
  },
};
