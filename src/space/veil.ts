import type Phaser from 'phaser';
import { VIEW } from '../config/tuning';
import type { Point } from '../logic/lens';

const VEIL_GLSL = `
#pragma phaserTemplate(shaderName)
precision highp float;

varying vec2 outTexCoord;
uniform vec2 uSize;
uniform vec2 uHole;
uniform vec2 uReach;     // where the dark starts, and where it is complete
uniform float uDark;

void main()
{
  vec2 pixel = vec2(outTexCoord.x, 1.0 - outTexCoord.y) * uSize;
  float dark = smoothstep(uReach.x, uReach.y, length(pixel - uHole)) * uDark;
  gl_FragColor = vec4(vec3(0.02, 0.017, 0.038) * dark, dark);
}
`;

/**
 * A dark cloth with a soft round hole. It dims the whole picture except for
 * one place, which is a calm way to say "look here" without moving anything.
 */
export class Veil {
  /** 0 is invisible, 1 is completely dark outside the hole. */
  dark = 0;
  readonly shader: Phaser.GameObjects.Shader;

  constructor(scene: Phaser.Scene, hole: Point, reach: readonly [from: number, to: number]) {
    this.shader = scene.add.shader(
      {
        name: 'Veil',
        fragmentSource: VEIL_GLSL,
        initialUniforms: {
          uSize: [VIEW.width, VIEW.height],
          uHole: [hole.x, hole.y],
          uReach: [...reach],
        },
        setupUniforms: (set: (name: string, value: unknown) => void) => set('uDark', this.dark),
      },
      VIEW.width / 2,
      VIEW.height / 2,
      VIEW.width,
      VIEW.height,
    );
  }
}
