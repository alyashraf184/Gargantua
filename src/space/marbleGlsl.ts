import { NOISE_2D, NOISE_3D } from './noiseGlsl';

/** Paints a planet as a polished agate marble, lit from one side by its star. */
export const MARBLE_GLSL = `
#extension GL_OES_standard_derivatives : enable
#pragma phaserTemplate(shaderName)
precision highp float;

varying vec2 outTexCoord;

uniform float uReach;       // how much bigger the square is than the planet
uniform float uPixel;       // the size of one pixel, if the planet's radius is 1
uniform float uFine;        // 1 when there is room for the finest lines, 0 when it is tiny
uniform float uTurn;        // how far it has turned, in radians
uniform float uSeed;
uniform float uLayers;
uniform float uEye;         // 0: layers from top to bottom. 1: rings around one spot
uniform vec3 uBand[4];      // the stone, from dark to light
uniform vec3 uSeam;
uniform float uSeamGlow;    // above 0 the seams shine by themselves, like lava
uniform vec3 uAir;
uniform vec2 uSun;          // which way the star is
uniform float uFade;
uniform float uDark;        // 1 is only a shadow of itself, for a planet that nobody can visit yet

${NOISE_2D}
${NOISE_3D}

vec3 stone(float t)
{
  vec3 low = mix(uBand[0], uBand[1], clamp(t * 3.0, 0.0, 1.0));
  vec3 high = mix(uBand[2], uBand[3], clamp(t * 3.0 - 2.0, 0.0, 1.0));
  return mix(low, high, smoothstep(0.33, 0.66, t));
}

void main()
{
  vec2 p = vec2(outTexCoord.x * 2.0 - 1.0, 1.0 - outTexCoord.y * 2.0) * uReach;
  float r = length(p);
  float edge = smoothstep(1.0 + uPixel, 1.0 - uPixel, r);

  // A soft glow around the planet, stronger on the side of its star.
  float facing = 0.5 + 0.5 * dot(p / max(r, 0.001), uSun);
  float halo = exp(-max(r - 1.0, 0.0) * 8.5) * (0.06 + 0.5 * facing * facing);
  halo *= smoothstep(uReach, uReach * 0.8, r) * (1.0 - edge);
  vec3 color = uAir * halo;

  if (edge > 0.0)
  {
    // Turn the flat circle into a ball, and tilt and turn that ball.
    float z = sqrt(max(1.0 - r * r, 0.0));
    vec3 normal = vec3(p, z);
    vec3 tilted = vec3(p.x * 0.94 - p.y * 0.34, p.x * 0.34 + p.y * 0.94, z);
    float c = cos(uTurn);
    float s = sin(uTurn);
    vec3 spot = vec3(tilted.x * c - tilted.z * s, tilted.y, tilted.x * s + tilted.z * c);

    // The same recipe as the dust: hills, cut into layers of uneven width.
    float slow = hills3(spot * 1.15 + uSeed);
    float quick = hills3(spot * 2.7 + uSeed * 1.7 + slow * 1.5);
    float rings = length(spot - vec3(0.55, -0.35, 0.76)) * 0.9;
    float height = mix(spot.y * 0.5 + 0.5, rings, uEye);
    height = (height + (slow - 0.5) * 0.75 + (quick - 0.5) * 0.26) * uLayers;
    height += 0.8 * sin(height * 1.2);
    float slope = clamp(fwidth(height), 0.0005, 0.6);
    float layer = floor(height);
    float within = height - layer;
    float next = smoothstep(1.0 - slope * 1.5, 1.0, within);
    float shade = mix(dice(vec2(layer, uSeed)), dice(vec2(layer + 1.0, uSeed)), next);
    vec3 rock = stone(clamp(shade * 0.86 + within * (1.0 - next) * 0.14, 0.0, 1.0));

    float side = min(within, 1.0 - within) / slope;
    float luck = dice(vec2(within > 0.5 ? layer + 1.0 : layer, uSeed + 4.0));
    float seam = exp(-side * side * mix(0.4, 0.7, uFine)) * smoothstep(0.35, 0.8, luck);
    float hairs = 3.0 + floor(shade * 3.0);
    float hair = abs(fract(within * hairs) - 0.5) / hairs / slope;
    float hairline = exp(-hair * hair * 1.4) * step(0.5, dice(vec2(layer, uSeed + 8.0)));
    // On a small picture there is no room for fine lines, so they fade away.
    seam *= smoothstep(0.6, 0.2, slope);
    hairline *= smoothstep(0.24, 0.07, slope) * uFine;
    float detail = smoothstep(0.05, 0.35, z);

    // Light from the star, and the soft strip between day and night.
    vec3 sun = normalize(vec3(uSun, 0.42));
    float facingSun = dot(normal, sun);
    float day = smoothstep(-0.16, 0.62, facingSun);
    float dusk = exp(-pow((facingSun - 0.02) / 0.17, 2.0));

    vec3 lit = rock * (0.07 + 1.05 * day) + rock * uAir * dusk * 0.55 + uAir * dusk * 0.05;
    lit += uSeam * (seam * 0.55 + hairline * 0.2) * detail * (0.06 + 0.94 * day) * (1.0 - uSeamGlow);

    // Seams that glow by themselves, brightest where the ground faces the star.
    float heat = 0.5 + 0.5 * smoothstep(0.3, 0.7, quick);
    float ember = (seam + exp(-side * 0.42) * 0.22 * smoothstep(0.35, 0.8, luck)) * smoothstep(0.08, 0.36, z);
    lit += uSeam * ember * heat * uSeamGlow * (0.55 + 0.75 * day);

    // Polish: one soft highlight, and light creeping around the rim.
    vec3 halfway = normalize(sun + vec3(0.0, 0.0, 1.0));
    float gloss = max(dot(normal, halfway), 0.0);
    lit += vec3(1.0, 0.97, 0.94) * (pow(gloss, 90.0) * 0.42 + pow(gloss, 14.0) * 0.07) * day;
    lit += uAir * pow(1.0 - z, 3.0) * (0.05 + 0.75 * day);

    lit += (dice(gl_FragCoord.xy) - 0.5) * 0.025;
    lit = mix(lit, vec3(dot(lit, vec3(0.34, 0.5, 0.16))) * vec3(0.17, 0.16, 0.22) + uAir * pow(1.0 - z, 4.0) * 0.06, uDark);
    color = mix(color * (1.0 - 0.8 * uDark), lit, edge);
  }

  gl_FragColor = vec4(color, edge) * uFade;
}
`;
