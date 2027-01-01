import type Phaser from 'phaser';

/** The picture is this many times wider than the star. */
const ROOM = 11;

/**
 * The thin, hot air around a star. It is there all the time, but far too faint to
 * see, until something dims the star. This small program runs on the graphics card.
 */
const FRAGMENT_SOURCE = `
#pragma phaserTemplate(shaderName)
precision highp float;

uniform float uTime;
uniform float uStrength;
uniform float uRoom;
uniform vec2 uBead;
uniform float uBeadStrength;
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
  return (0.5 * noise(p) + 0.3 * noise(p * 2.1 + 5.3) + 0.2 * noise(p * 4.3 + 1.7));
}

void main ()
{
  // The star has radius 1 in these coordinates.
  vec2 p = (outTexCoord - 0.5) * uRoom;
  p.y = -p.y;
  float r = length(p);
  vec2 way = p / max(r, 0.001);
  float outside = max(0.0, r - 1.0);
  float slow = uTime * 0.035;

  // Long streamers. Every direction has its own length, and it changes slowly.
  float wide = clouds(way * 1.7 + vec2(3.1, slow));
  float fine = clouds(way * 6.5 + vec2(-slow * 1.3, 8.2) + outside * 0.12);
  float hair = noise(way * 30.0 + vec2(slow * 2.0, outside * 0.7));
  float reach = mix(0.35, 2.7, wide * wide * 1.5) * mix(0.72, 1.25, fine);
  float streamers = exp(-outside / max(0.12, reach)) * (0.62 + 0.5 * fine + 0.2 * hair);
  // A soft veil of light holds them together, and a bright line lies on the edge of the star.
  float veil = exp(-outside * 0.8) * 0.2;
  float line = exp(-outside * 34.0) * 1.3 + exp(-outside * 6.5) * 0.4;
  float breath = 0.96 + 0.04 * sin(uTime * 0.5);
  float light = (streamers * 0.52 + veil + line) * breath;
  light *= smoothstep(0.965, 1.0, r) * (1.0 - smoothstep(uRoom * 0.28, uRoom * 0.49, r));

  vec3 hot = vec3(1.0, 0.86, 0.72);
  vec3 rose = vec3(1.0, 0.46, 0.4);
  vec3 violet = vec3(0.5, 0.3, 0.92);
  vec3 tone = mix(hot, rose, smoothstep(0.0, 0.8, outside));
  tone = mix(tone, violet, smoothstep(0.6, 3.2, outside));
  vec3 color = tone * light * uStrength;

  // One last pearl of light, where the planet lets go of the star.
  vec2 q = p - uBead;
  float away = length(q);
  float pearl = exp(-away * 6.0) * 2.6 + exp(-away * 1.5) * 0.62;
  float rays = exp(-abs(q.y) * 22.0) * exp(-abs(q.x) * 0.95) + 0.6 * exp(-abs(q.x) * 26.0) * exp(-abs(q.y) * 1.7);
  color += vec3(1.0, 0.9, 0.78) * (pearl + rays * 0.85) * uBeadStrength;

  // Where a lot of light comes together, it gets softer and not just white.
  color = 1.0 - exp(-color * 1.15);
  // A grain too fine to see hides the steps between two shades of dark.
  color += (random(outTexCoord * 917.0) - 0.5) / 255.0 * uStrength;
  gl_FragColor = vec4(max(color, 0.0), 0.0);
}
`;

/** The corona of a star, and the pearl of light at its edge. */
export class Corona {
  readonly shape: Phaser.GameObjects.Shader;
  /** From 0 to 1. */
  strength = 0;
  /** Where the pearl is, counted in star radii from the middle, and how bright. */
  pearl = { x: 0, y: 0, strength: 0 };

  constructor(scene: Phaser.Scene, radius: number, isStill: () => boolean) {
    const size = radius * ROOM;
    this.shape = scene.add.shader(
      {
        name: 'Corona',
        fragmentSource: FRAGMENT_SOURCE,
        initialUniforms: { uRoom: ROOM },
        setupUniforms: (setUniform: (name: string, value: unknown) => void) => {
          setUniform('uTime', isStill() ? 40 : 40 + ((scene.time.now / 1000) % 5000));
          setUniform('uStrength', this.strength);
          setUniform('uBead', [this.pearl.x, this.pearl.y]);
          setUniform('uBeadStrength', this.pearl.strength);
        },
      },
      0,
      0,
      size,
      size,
    );
  }
}
