import type Phaser from 'phaser';
import type { Point } from '../logic/lens';
import { starColor } from '../logic/starColor';
import { NOISE_2D, NOISE_3D } from './noiseGlsl';

/** The square we draw on is this much bigger than the star, to fit its glow. */
const REACH = 3.4;

/** A soft, slowly moving disc with a quiet glow and a few faint rings around it. */
const STAR_GLSL = `
#pragma phaserTemplate(shaderName)
precision highp float;

varying vec2 outTexCoord;

uniform float uReach;
uniform float uTime;
uniform float uSeed;
uniform vec3 uColor;

${NOISE_2D}
${NOISE_3D}

void main()
{
  vec2 p = vec2(outTexCoord.x * 2.0 - 1.0, 1.0 - outTexCoord.y * 2.0) * uReach;
  float r = length(p);
  vec2 outward = p / max(r, 0.001);
  float breath = 1.0 + 0.05 * sin(uTime * 0.6 + uSeed);

  // The surface: slow currents, a bit darker toward the edge like a real star.
  float z = sqrt(max(1.0 - r * r, 0.0));
  vec3 spot = vec3(p, z) * 1.9 + vec3(uTime * 0.035, uSeed, -uTime * 0.02);
  float flow = hills3(spot + hills3(spot * 1.7 + 4.0) * 1.3);
  float layers = flow * 9.0;
  float surface = mix(dice(vec2(floor(layers), uSeed)), dice(vec2(floor(layers) + 1.0, uSeed)),
    smoothstep(0.3, 1.0, fract(layers)));
  vec3 disc = uColor * (0.70 + 0.22 * z) * (0.93 + 0.12 * surface);
  disc += vec3(1.0, 0.82, 0.66) * (0.10 + uColor.g * uColor.g * 0.40) * z;
  float body = smoothstep(1.06, 0.90, r);

  // The glow, with thin wavy rings in it: agate again.
  float away = max(r - 0.92, 0.0);
  float glow = (exp(-away * 3.4) * 0.60 + exp(-away * 1.2) * 0.20) * breath;
  float wave = hills(outward * 1.6 + uSeed + uTime * 0.02) - 0.5;
  float rings = away * 3.6 + wave * 1.5 * away;
  float ring = smoothstep(0.80, 1.0, 1.0 - abs(fract(rings) - 0.5) * 2.0 * 0.9);
  glow *= 1.0 + ring * 0.24;
  glow *= smoothstep(uReach, uReach * 0.55, r);

  vec3 color = mix(uColor * glow, disc, body);
  color += (dice(gl_FragCoord.xy) - 0.5) * 0.02 * (body + glow);
  // Only the disc hides what is behind it. The glow just adds light.
  gl_FragColor = vec4(color, body);
}
`;

export function addStarDisc(
  scene: Phaser.Scene,
  place: Point,
  radius: number,
  kelvin: number,
  isStill: () => boolean,
): Phaser.GameObjects.Shader {
  const size = radius * 2 * REACH;
  return scene.add.shader(
    {
      name: 'StarDisc',
      fragmentSource: STAR_GLSL,
      initialUniforms: { uReach: REACH, uColor: starColor(kelvin), uSeed: kelvin / 97, uTime: 0 },
      setupUniforms: (set: (name: string, value: unknown) => void) => {
        if (!isStill()) set('uTime', scene.game.loop.getDuration() % 3600);
      },
    },
    place.x,
    place.y,
    size,
    size,
  );
}
