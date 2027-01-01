import type { Recipe } from './effectRecipes';
import type { WarpSound } from './gameAudio';
import { choir, glass, pad, starlight, thump } from './instruments';
import { between, frequencyOf } from './noteMath';

/**
 * The flight at warp speed. Each part has its own sound, so nothing is heard when somebody skips
 * it. All notes come from D major, like the music of the map that plays below.
 */
export const WARP_RECIPES: Readonly<Record<WarpSound, Recipe>> = {
  /** The engine takes a deep breath. It gets higher and higher, and stops right before the jump. */
  'warp-charge'(begin) {
    const voice = begin({ dry: 0.9, wet: 0.25 });
    const envelope = { attack: 1.7, release: 0.1 };
    const engine = voice.filter({ type: 'lowpass', frequency: 620, q: 0.8 });
    for (const frequency of [36.7, 55, 55.5]) {
      voice.tone({ type: 'sawtooth', frequency, glideTo: frequency * 3, gain: 0.16, envelope, into: engine });
    }
    voice.hiss({ color: 'pink', filter: { type: 'bandpass', frequency: 180, q: 0.9, glideTo: 2100 }, gain: 0.9, envelope });
    voice.tone({ frequency: 147, glideTo: 880, gain: 0.07, envelope });
    for (const [note, delay] of [['D5', 0.5], ['A5', 0.9], ['D6', 1.25]] as const) {
      const star = begin({ pan: between(-0.5, 0.5), dry: 0.3, wet: 0.7 });
      starlight(star, { frequency: frequencyOf(note), gain: 0.07, delay }, { attack: 0.3, release: 0.7 });
    }
  },

  /** A deep hit, and then the long roar of the tunnel. */
  'warp-jump'(begin) {
    const hit = begin({ dry: 1, wet: 0.45 });
    thump(hit, { frequency: 58, gain: 1.2 }, 1.3);
    hit.hiss({ color: 'brown', filter: { type: 'lowpass', frequency: 2600, glideTo: 110 }, gain: 1.2, envelope: { attack: 0.006, hold: 0.06, release: 1.5 } });
    hit.hiss({ color: 'white', filter: { type: 'bandpass', frequency: 5200, q: 0.6, glideTo: 700 }, gain: 0.28, envelope: { attack: 0.01, release: 0.8 } });
    const tunnel = begin({ dry: 0.9, wet: 0.4 });
    const long = { attack: 0.5, hold: 2.5, release: 0.75 };
    tunnel.hiss({ color: 'brown', filter: { type: 'lowpass', frequency: 260, glideTo: 560 }, gain: 1.1, envelope: long });
    tunnel.hiss({ color: 'pink', filter: { type: 'bandpass', frequency: 620, q: 0.7, glideTo: 1250 }, gain: 0.34, envelope: long });
    tunnel.tone({ frequency: 36.7, gain: 0.5, envelope: long });
    // Wide and far away, as if the light itself would sing.
    choir(begin({ dry: 0.25, wet: 0.8 }), ['D4', 'A4', 'E5'], 0.3, { attack: 1.1, hold: 1.5, release: 1.4 });
    pad(begin({ dry: 0.5, wet: 0.6 }), { notes: ['D3', 'A3'], gain: 0.34, brightness: 760, envelope: { attack: 0.9, hold: 1.7, release: 1.3 } });
  },

  /** A whole sun races past the window. First it sounds high, and then low. */
  'warp-pass'(begin) {
    const side = Math.random() < 0.5 ? -0.6 : 0.6;
    const voice = begin({ pan: side, dry: 0.9, wet: 0.35 });
    voice.hiss({ color: 'pink', filter: { type: 'bandpass', frequency: 1700, q: 0.8, glideTo: 240 }, gain: 1.1, envelope: { attack: 0.26, release: 0.42 } });
    voice.tone({ type: 'triangle', frequency: 190, glideTo: 82, gain: 0.3, envelope: { attack: 0.24, release: 0.4 } });
  },

  /** Everything stops, and it is suddenly quiet. Then there is a planet. */
  'warp-exit'(begin) {
    const hit = begin({ dry: 1, wet: 0.55 });
    hit.hiss({ color: 'white', filter: { type: 'bandpass', frequency: 500, q: 0.8, glideTo: 3600 }, gain: 0.36, envelope: { attack: 0.11, release: 0.06 } });
    thump(hit, { frequency: 64, gain: 1.05, delay: 0.12 }, 1.1);
    hit.hiss({ color: 'brown', filter: { type: 'lowpass', frequency: 1300, glideTo: 70 }, gain: 0.9, envelope: { attack: 0.01, release: 1.6 }, delay: 0.12 });
    const wide = begin({ dry: 0.55, wet: 0.75 });
    const light = { attack: 0.45, hold: 0.5, release: 2.4 };
    pad(wide, { notes: ['D3', 'A3', 'D4', 'F#4'], gain: 0.4, brightness: 1300, envelope: light, delay: 0.2 });
    choir(wide, ['A4', 'D5'], 0.2, light);
    for (const [note, delay] of [['A5', 0.55], ['F#5', 0.95], ['D6', 1.35]] as const) {
      glass(wide, { frequency: frequencyOf(note), gain: 0.16, delay }, 1.8);
    }
  },
};
