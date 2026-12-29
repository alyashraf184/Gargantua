import type Phaser from 'phaser';
import { VIEW } from '../config/tuning';
import type { Point } from '../logic/lens';
import type { Rgb } from '../logic/starColor';
import { DEEP_FIELD_GLSL, MOST_LAMPS } from './deepFieldGlsl';

/** The colors of the faint dust between the stars. */
export interface DustColors {
  deep: Rgb;
  light: Rgb;
  /** The fine bright lines between two layers. */
  seam: Rgb;
}

/** A star with a name, at a place in the endless sky. The lens bends it like all the others. */
export interface Lamp extends Point {
  size: number;
  /** 0 is off, 1 is normal. */
  light: number;
  color: Rgb;
}

const QUIET_DUST: DustColors = {
  deep: [0.035, 0.03, 0.085],
  light: [0.12, 0.065, 0.15],
  seam: [0.42, 0.3, 0.42],
};

/**
 * Everything about the picture that can change. Set any of these at any time.
 * All lengths are in pixels.
 */
export class DeepFieldView {
  readonly scroll: Point = { x: 0, y: 0 };
  /** 0 keeps the stars and the rings of light perfectly still. */
  twinkle = 1;
  /** 1 is a normal sky. More pulls the stars into long sideways trails. */
  stretch = 1;
  stars = 1;
  dust = 1;
  dustColors = QUIET_DUST;

  readonly lens: Point = { x: VIEW.width / 2, y: VIEW.height / 2 };
  /** Radius of the ring of bent light. 0 means there is no lens. */
  ringRadius = 0;
  darkRadius = 0;
  /** How clearly the rim is mirrored inside the dark circle. */
  pond = 0;
  /** 0 is a closed, dark circle. 1 lets you see right through it. */
  open = 0;
  /** Strength of the thin rings of captured light. */
  captured = 0;
  lamps: readonly Lamp[] = [];
}

const NO_LAMP: Lamp = { x: 0, y: 0, size: 1, light: 0, color: [0, 0, 0] };

/** A full-screen sky behind everything else in a scene. */
export function addDeepField(scene: Phaser.Scene, view: DeepFieldView): Phaser.GameObjects.Shader {
  return scene.add.shader(
    {
      name: 'DeepField',
      fragmentSource: DEEP_FIELD_GLSL,
      setupUniforms: (set: (name: string, value: unknown) => void) => {
        set('uSize', [VIEW.width, VIEW.height]);
        set('uTime', scene.game.loop.getDuration() % 3600);
        set('uScroll', [view.scroll.x, view.scroll.y]);
        set('uTwinkle', view.twinkle);
        set('uStretch', view.stretch);
        set('uStars', view.stars);
        set('uDust', view.dust);
        set('uDustDeep', view.dustColors.deep);
        set('uDustLight', view.dustColors.light);
        set('uDustSeam', view.dustColors.seam);
        set('uLensCenter', [view.lens.x, view.lens.y]);
        set('uRing', view.ringRadius);
        set('uDark', view.darkRadius);
        set('uPond', view.pond);
        set('uOpen', view.open);
        set('uCaptured', view.captured);
        const lamps = Array.from({ length: MOST_LAMPS }, (_, index) => view.lamps[index] ?? NO_LAMP);
        set('uLamp[0]', lamps.flatMap(({ x, y, size, light }) => [x, y, size, light]));
        set('uLampColor[0]', lamps.flatMap(({ color }) => color));
      },
    },
    VIEW.width / 2,
    VIEW.height / 2,
    VIEW.width,
    VIEW.height,
  );
}
