import Phaser from 'phaser';
import { sharpnessOf } from '../view';
import { rgb } from './color';

/**
 * A living star: a disc with slow boiling patterns, dark spots and a soft glow.
 * It is drawn by a small program that runs on the graphics card.
 */
export interface StarLook {
  /** Of the disc, in pixels. The glow reaches further. */
  radius: number;
  /** From the bright middle of the disc to its darker edge. */
  middle: string;
  edge: string;
  glow: string;
  glowStrength: number;
  /** 0 for a clean disc, 1 for a very spotty one. */
  spots: number;
  /** How strong the boiling pattern is. Hotter stars look smoother: use less. */
  texture: number;
}

/** The picture is this many times wider than the disc, to fit the glow. */
const ROOM = 3.4;

const FRAGMENT_SOURCE = `
#pragma phaserTemplate(shaderName)
precision highp float;

uniform float uTime;
uniform float uFade;
uniform float uDusk;
uniform float uRoom;
uniform float uSoftness;
uniform vec3 uMiddle;
uniform vec3 uEdge;
uniform vec3 uGlow;
uniform float uGlowStrength;
uniform float uSpots;
uniform float uTexture;
varying vec2 outTexCoord;

float random (vec2 p)
{
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise (vec2 p)
{
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(random(i), random(i + vec2(1.0, 0.0)), f.x),
    mix(random(i + vec2(0.0, 1.0)), random(i + vec2(1.0, 1.0)), f.x),
    f.y);
}

float clouds (vec2 p)
{
  float sum = 0.5 * noise(p);
  sum += 0.25 * noise(p * 2.03 + 7.1);
  sum += 0.125 * noise(p * 4.1 + 3.7);
  return sum / 0.875;
}

void main ()
{
  // The disc has radius 1 in these coordinates.
  vec2 p = (outTexCoord - 0.5) * uRoom;
  float r = length(p);

  // Bend the pattern around the ball, so it looks round and not flat.
  float height = sqrt(max(0.0, 1.0 - r * r));
  vec2 onBall = p / (0.55 + 0.45 * height);

  float slow = uTime * 0.02;
  float boil = clouds(onBall * 7.0 + vec2(slow, -slow * 0.7) + clouds(onBall * 3.0 - slow) * 2.0);
  // Thin wavy bands, the same handwriting as the rocks in this game.
  float bands = 0.5 + 0.5 * sin(onBall.y * 34.0 + clouds(onBall * 2.2 + slow * 0.5) * 11.0);
  float spot = smoothstep(0.66, 0.8, clouds(onBall * 3.4 + vec2(4.0 + slow * 0.8, 1.7))) * uSpots;

  float pattern = 1.0 + ((0.94 + 0.1 * boil) * (0.95 + 0.07 * bands) - 1.0) * uTexture;
  float light = (0.8 + 0.2 * height) * pattern;
  float mottled = ((boil - 0.5) * 0.35 + (bands - 0.5) * 0.12) * uTexture;
  float warmth = clamp(pow(height, 0.8) + mottled, 0.0, 1.0);
  vec3 disc = mix(uEdge, uMiddle, warmth) * light * 1.08;
  disc = mix(disc, uEdge * 0.72, spot * 0.7);

  // Dimmed, it glows like the last piece of coal in a fire, and its pattern comes out.
  vec3 ember = uEdge * vec3(0.62, 0.34, 0.42) * (0.35 + 1.1 * boil) * (0.5 + 0.5 * height);
  disc = mix(disc, ember, uDusk);

  float inside = 1.0 - smoothstep(1.0 - uSoftness, 1.0 + uSoftness, r);
  float outside = max(0.0, r - 1.0);
  float halo = exp(-outside * 6.0) * 0.5 + exp(-outside * 1.6) * 0.45;
  // The glow has to reach zero before the picture ends.
  halo *= (1.0 - smoothstep(uRoom * 0.24, uRoom * 0.5, r)) * uGlowStrength;
  halo *= (0.97 + 0.03 * sin(uTime * 0.7)) * (1.0 - 0.86 * uDusk);

  vec3 color = disc * inside + uGlow * halo * (1.0 - inside);
  float opacity = max(inside, halo * 0.35 * (1.0 - inside));
  gl_FragColor = vec4(color, opacity) * uFade;
}
`;

export class Star {
  readonly shape: Phaser.GameObjects.Shader;
  /** 0 is invisible, 1 is normal. Phaser's own setAlpha has no effect here. */
  opacity = 1;
  /** 0 is its usual light. At 1 it only glows like embers. */
  dusk = 0;

  constructor(scene: Phaser.Scene, look: StarLook, isStill: () => boolean) {
    const size = look.radius * 2 * (ROOM / 2);
    const share = (hex: string): number[] => rgb(hex).map((value) => value / 255);
    this.shape = scene.add.shader(
      {
        name: 'Star',
        fragmentSource: FRAGMENT_SOURCE,
        initialUniforms: {
          uRoom: ROOM,
          uSoftness: 1 / (look.radius * sharpnessOf(scene)),
          uMiddle: share(look.middle),
          uEdge: share(look.edge),
          uGlow: share(look.glow),
          uGlowStrength: look.glowStrength,
          uSpots: look.spots,
          uTexture: look.texture,
        },
        setupUniforms: (setUniform: (name: string, value: unknown) => void) => {
          setUniform('uTime', isStill() ? 40 : 40 + (scene.time.now / 1000) % 5000);
          setUniform('uFade', this.opacity);
          setUniform('uDusk', this.dusk);
        },
      },
      0,
      0,
      size,
      size,
    );
  }
}
