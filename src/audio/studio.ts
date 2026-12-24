import { makeNoise, type NoiseColor } from './buffers';

/** What every sound needs, prepared once and then shared. */
export interface Studio {
  readonly context: BaseAudioContext;
  /**
   * Raw noise. Each color is made when something needs it for the first time.
   * Making all of them at once would stall the game at the first key press.
   */
  noise(color: NoiseColor): AudioBuffer;
  /** One slow wave, but starting at different points of its swing. */
  readonly swings: readonly PeriodicWave[];
}

const SWING_COUNT = 8;

export function makeStudio(context: BaseAudioContext): Studio {
  const finished = new Map<NoiseColor, AudioBuffer>();
  return {
    context,
    noise(color) {
      const buffer = finished.get(color) ?? makeNoise(context, color);
      finished.set(color, buffer);
      return buffer;
    },
    swings: Array.from({ length: SWING_COUNT }, (_, i) => {
      const start = (i / SWING_COUNT) * Math.PI * 2;
      return new PeriodicWave(context, {
        real: [0, Math.sin(start)],
        imag: [0, Math.cos(start)],
        disableNormalization: true,
      });
    }),
  };
}
