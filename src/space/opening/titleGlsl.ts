import { NOISE_2D } from '../noiseGlsl';

/** Half as thick as a letter, in the units of our alphabet. */
const THICK = '8.2';

/** Letters of dark metal in front of a star. Everything is measured from one picture of distances. */
export const TITLE_GLSL = `
#pragma phaserTemplate(shaderName)
precision highp float;

varying vec2 outTexCoord;

uniform sampler2D uLetters;
uniform vec2 uSize;
uniform vec2 uMiddle;
uniform vec2 uHalf;
uniform float uUnit;       // pixels per unit of the alphabet
uniform float uZoom;
uniform vec3 uSun;         // place in the picture, and radius
uniform float uGlare;
uniform float uShown;
uniform float uFace;       // 0: only an outline against the light. 1: the light has reached it
uniform float uFlash;
uniform float uTime;

const float REACH = 20.0;
const vec3 EMBER = vec3(1.0, 0.43, 0.17);
const vec3 GOLD = vec3(1.0, 0.72, 0.42);
const vec3 IVORY = vec3(1.0, 0.95, 0.87);

${NOISE_2D}

// How far this place is from the middle of the closest line. In units of the alphabet.
float far(vec2 pixel)
{
  vec2 uv = ((pixel - uMiddle) / uZoom + uHalf) / (uHalf * 2.0);
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return REACH;
  return (1.0 - texture2D(uLetters, vec2(uv.x, 1.0 - uv.y)).r) * REACH;
}

void main()
{
  vec2 pixel = vec2(outTexCoord.x, 1.0 - outTexCoord.y) * uSize;
  vec2 toSun = uSun.xy - pixel;
  float away = length(toSun);
  vec2 way = toSun / max(away, 0.001);

  float here = far(pixel);
  float soft = 0.75 / uUnit;
  float body = smoothstep(${THICK} + soft, ${THICK} - soft, here);

  // ---- Shadows in the light: walk toward the star, and count the metal on the way ----
  float blocked = 0.0;
  float weight = 1.0;
  float total = 0.0;
  float stride = min(away, 330.0) / 30.0;
  float start = dice(pixel + fract(uTime) * 37.0);
  for (int i = 0; i < 30; i++)
  {
    float d = far(pixel + way * (float(i) + start) * stride);
    blocked += smoothstep(${THICK} + 1.0, ${THICK} - 1.0, d) * weight;
    total += weight;
    weight *= 0.955;
  }
  blocked = clamp(blocked / total * 2.3, 0.0, 1.0);
  float reach = exp(-away / 420.0);
  // The haze between the letters is lit, except where a letter stands in the way.
  float haze = reach * uGlare * (0.30 + 0.5 * uFlash);
  vec3 light = mix(EMBER, GOLD, 0.35) * haze * (1.0 - blocked) * (0.75 + 0.5 * hills(way * 7.0 + uTime * 0.05));
  float shade = blocked * 0.62 * uGlare;

  // Light creeps around the edges, and it is strongest on the side of the star.
  float outside = max(here - ${THICK}, 0.0);
  float corona = exp(-outside * 0.62) * (1.0 - body) * (1.0 - smoothstep(15.0, 19.5, here) );
  light += mix(EMBER, GOLD, 0.5) * corona * (0.30 + 1.1 * uFlash) * (0.35 + reach) * uGlare;

  // ---- The metal ----
  vec3 metal = vec3(0.0);
  if (body > 0.0)
  {
    float e = 1.2;
    vec2 slope = vec2(far(pixel + vec2(e, 0.0)) - far(pixel - vec2(e, 0.0)), far(pixel + vec2(0.0, e)) - far(pixel - vec2(0.0, e)));
    vec2 outward = slope / max(length(slope), 0.0001);
    float bevel = smoothstep(${THICK} - 3.4, ${THICK} - 0.6, here);
    float toward = dot(outward, way);

    // From the bottom to the top, the light climbs up the letters.
    float height = (uMiddle.y + uHalf.y * 0.62 - pixel.y) / (uHalf.y * 1.24);
    float risen = smoothstep(height - 0.35, height + 0.25, uFace * 1.35);
    float brushed = 0.93 + 0.07 * hills(vec2(pixel.x * 0.9, pixel.y * 0.02));
    vec3 face = mix(GOLD, IVORY, smoothstep(0.0, 0.7, height)) * brushed;
    vec3 dark = vec3(0.020, 0.014, 0.020);

    metal = mix(dark, face * 0.90, risen);
    // A beveled edge: bright where it looks at the star, dark on the other side.
    metal += mix(EMBER, IVORY, 0.55) * bevel * max(toward, 0.0) * (0.75 + 0.9 * uFlash) * uGlare * (1.0 - 0.45 * risen);
    metal *= 1.0 - 0.42 * bevel * max(-toward, 0.0) * risen;
    // One thin line is engraved in the middle, as on the first page of the game.
    // At first it glows like hot wire, and that is all you see of the name.
    float groove = smoothstep(2.6, 1.7, here);
    float wire = smoothstep(1.7, 0.7, here);
    metal = mix(metal, vec3(0.16, 0.065, 0.045), groove * 0.92);
    metal += mix(EMBER, GOLD, 0.35) * wire * (0.85 - 0.25 * risen + 1.2 * uFlash);
  }

  vec3 color = light * (1.0 - body) + metal * body;
  float solid = max(body, shade * (1.0 - body));
  color += GOLD * uFlash * 0.35 * exp(-away / 260.0) * (1.0 - body);
  gl_FragColor = vec4(color, solid) * uShown;
}
`;
