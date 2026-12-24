import type { Ground } from './gameAudio';
import { thump } from './instruments';
import { between } from './noteMath';
import type { Voice } from './voice';

/**
 * Boots on the three kinds of ground. The same recipe serves a quiet step and a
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
};
