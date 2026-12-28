import type { Ground } from './gameAudio';
import { bubble, thump } from './instruments';
import { between } from './noteMath';
import type { Voice } from './voice';

/**
 * Boots on every kind of ground. The same recipe serves a quiet step and a
 * hard landing: `weight` goes from about 0.3 (a step) to 1 (a long fall).
 */
export const GROUND_CONTACT: Readonly<Record<Ground, (voice: Voice, weight: number) => void>> = {
  /** Soft dust: a muffled puff, almost no impact. */
  twilight(voice, weight) {
    voice.hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: between(620, 820), q: 0.6, glideTo: 300 },
      gain: 3.4 * weight,
      envelope: { attack: 0.014, release: 0.11 + 0.3 * weight },
    });
    thump(voice, { frequency: between(98, 112), gain: 0.5 * weight }, 0.1 + 0.15 * weight);
  },

  /** Frozen snow: many tiny cracks right after each other. */
  ice(voice, weight) {
    const cracks = Math.round(5 + 7 * weight);
    for (let i = 0; i < cracks; i++) {
      voice.hiss({
        color: 'white',
        filter: { type: 'bandpass', frequency: between(1500, 4200), q: 2 },
        gain: between(1.2, 3.6) * weight,
        envelope: { attack: 0.002, release: between(0.02, 0.06) },
        delay: (i / cracks) * (0.08 + 0.12 * weight) + between(0, 0.014),
      });
    }
    voice.hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: between(700, 950), q: 0.9 },
      gain: 2.6 * weight,
      envelope: { attack: 0.004, release: 0.1 + 0.14 * weight },
    });
    thump(voice, { frequency: 125, gain: 0.3 * weight }, 0.1);
  },

  /** Solid rock on a heavy planet: a deep knock and a little grit. */
  lava(voice, weight) {
    thump(voice, { frequency: between(78, 88), gain: 0.95 * weight }, 0.16 + 0.2 * weight);
    voice.hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: between(380, 480), q: 1.1 },
      gain: 4.2 * weight,
      envelope: { attack: 0.003, release: 0.08 + 0.12 * weight },
    });
    voice.hiss({
      color: 'white',
      filter: { type: 'bandpass', frequency: between(1300, 1900), q: 1.5 },
      gain: 0.7 * weight,
      envelope: { attack: 0.002, release: 0.03 + 0.05 * weight },
      delay: between(0.02, 0.05),
    });
  },

  /** A thin crust of frost over dust: a soft crunch. */
  storm(voice, weight) {
    voice.hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: between(820, 1050), q: 0.7, glideTo: 420 },
      gain: 3 * weight,
      envelope: { attack: 0.008, release: 0.1 + 0.24 * weight },
    });
    for (let i = 0; i < 4; i++) {
      voice.hiss({
        color: 'white',
        filter: { type: 'bandpass', frequency: between(1900, 3400), q: 2.2 },
        gain: between(0.9, 2) * weight,
        envelope: { attack: 0.002, release: 0.035 },
        delay: i * 0.024 + between(0, 0.012),
      });
    }
    thump(voice, { frequency: between(104, 118), gain: 0.45 * weight }, 0.1 + 0.12 * weight);
  },

  /** Wet ice, or the soft mud of an ocean floor: a small splash and a drop. */
  deep(voice, weight) {
    voice.hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: between(900, 1200), q: 0.9, glideTo: 480 },
      gain: 2.8 * weight,
      envelope: { attack: 0.006, release: 0.09 + 0.22 * weight },
    });
    bubble(voice, { frequency: between(420, 640), gain: 0.35 * weight, delay: between(0.02, 0.05) });
    thump(voice, { frequency: between(100, 114), gain: 0.5 * weight }, 0.1 + 0.14 * weight);
  },

  /** No air carries the sound. You only hear your boots through your own suit: dull, and very close. */
  bare(voice, weight) {
    thump(voice, { frequency: between(84, 96), gain: 0.85 * weight }, 0.12 + 0.18 * weight);
    voice.hiss({
      color: 'brown',
      filter: { type: 'lowpass', frequency: between(420, 560) },
      gain: 3.4 * weight,
      envelope: { attack: 0.004, release: 0.07 + 0.12 * weight },
    });
    // Grit below the soles.
    voice.hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: between(760, 980), q: 1.3 },
      gain: 1.2 * weight,
      envelope: { attack: 0.004, release: 0.05 },
      delay: between(0.015, 0.035),
    });
  },

  /** Boots on a thin metal deck. It rings a little, and below it there is nothing. */
  blue(voice, weight) {
    thump(voice, { frequency: between(112, 126), gain: 0.95 * weight }, 0.14 + 0.04 * weight);
    voice.hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: between(900, 1150), q: 1.4 },
      gain: 4.2 * weight,
      envelope: { attack: 0.002, release: 0.07 },
    });
    // Two notes that do not fit together make it sound like metal.
    const pitch = between(0.96, 1.04);
    for (const [frequency, gain, release] of [[412, 0.2, 0.26], [683, 0.11, 0.2]] as const) {
      voice.tone({
        type: 'triangle',
        frequency: frequency * pitch,
        gain: gain * weight,
        envelope: { attack: 0.002, release: release + 0.2 * weight },
      });
    }
  },

  /** Soft ash with small, hard crumbs in it. */
  ash(voice, weight) {
    voice.hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: between(480, 620), q: 0.8, glideTo: 300 },
      gain: 5.6 * weight,
      envelope: { attack: 0.008, release: 0.1 + 0.16 * weight },
    });
    voice.tone({
      type: 'sine',
      frequency: between(104, 122),
      glideTo: 66,
      gain: 0.55 * weight,
      envelope: { attack: 0.004, release: 0.13 },
    });
    for (let i = 0; i < 3; i++) {
      voice.hiss({
        color: 'white',
        filter: { type: 'bandpass', frequency: between(1700, 3100), q: 5 },
        gain: between(0.6, 1.3) * weight,
        envelope: { attack: 0.002, release: 0.022 },
        delay: between(0.01, 0.11),
      });
    }
  },

  /** Heavy boots on hard snow. It squeaks a little, and the ice below it sounds hollow. */
  floes(voice, weight) {
    voice.hiss({
      color: 'pink',
      filter: { type: 'bandpass', frequency: between(1050, 1350), q: 0.9, glideTo: 640 },
      gain: 3 * weight,
      envelope: { attack: 0.004, release: 0.08 + 0.16 * weight },
    });
    voice.hiss({
      color: 'white',
      filter: { type: 'bandpass', frequency: between(2300, 2900), q: 6, glideTo: 1900 },
      gain: 1.5 * weight,
      envelope: { attack: 0.012, release: 0.05 },
      delay: 0.012,
    });
    const hollow = between(168, 190);
    const envelope = { attack: 0.003, release: 0.12 + 0.08 * weight };
    voice.tone({ type: 'sine', frequency: hollow, glideTo: hollow * 0.8, gain: 0.22 * weight, envelope });
    thump(voice, { frequency: between(84, 94), gain: 0.75 * weight }, 0.13 + 0.18 * weight);
  },
};
