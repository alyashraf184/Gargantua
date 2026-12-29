import { NOISE_2D } from './noiseGlsl';

/** The picture has room for this many stars with a name. */
export const MOST_LAMPS = 6;

/**
 * The program that paints deep space. It runs on the graphics card, once for
 * every pixel, 60 times per second. It is written in GLSL, the language that
 * graphics cards speak.
 *
 * For each pixel it asks: "Which piece of the sky do I see here?" Without a
 * lens, that is the piece straight ahead. Near something very heavy the light
 * is bent, so the pixel shows a piece from somewhere else. That single change
 * turns points into arcs and rings, all by itself.
 */
export const DEEP_FIELD_GLSL = `
#extension GL_OES_standard_derivatives : enable
#pragma phaserTemplate(shaderName)
precision highp float;

varying vec2 outTexCoord;

uniform vec2 uSize;
uniform vec2 uScroll;
uniform float uTime;
uniform float uTwinkle;
uniform float uStretch;
uniform float uStars;

uniform float uDust;
uniform vec3 uDustDeep;
uniform vec3 uDustLight;
uniform vec3 uDustSeam;

uniform vec2 uLensCenter;
uniform float uRing;
uniform float uDark;
uniform float uPond;
uniform float uOpen;
uniform float uCaptured;

// Stars with a name. Place in the endless sky (x, y), size, and brightness.
uniform vec4 uLamp[${MOST_LAMPS}];
uniform vec3 uLampColor[${MOST_LAMPS}];

const vec3 NIGHT = vec3(0.020, 0.017, 0.038);
const vec3 DEEPEST = vec3(0.007, 0.006, 0.014);
const vec3 EMBER = vec3(1.0, 0.45, 0.27);
const vec3 GOLD = vec3(1.0, 0.77, 0.46);
const vec3 IVORY = vec3(1.0, 0.95, 0.88);
const vec3 ICE = vec3(0.68, 0.82, 1.0);

${NOISE_2D}

// ---- Dust: faint bands of color with fine seams, like polished agate ----

vec3 agateDust(vec2 sky, float bend, out float cloud)
{
  vec2 p = sky * 0.00150;
  float slow = hills(p + vec2(3.7, 8.1));
  float quick = hills(p * 2.1 + vec2(slow, -slow) * 1.9 + 19.1);
  cloud = smoothstep(0.36, 0.80, hills(p * 0.85 + vec2(41.0, 12.0) + slow * 0.6));

  // Slice the hills into layers. The sine squeezes some layers into tight
  // bundles and leaves others wide, which is what makes it look like agate.
  float height = (slow * 0.72 + quick * 0.28) * 24.0;
  height += 0.85 * sin(height * 1.15);
  float slope = max(fwidth(height), 0.0005);    // how much it changes per pixel
  float layer = floor(height);
  float within = height - layer;
  float next = smoothstep(1.0 - min(slope * 1.5, 0.5), 1.0, within);
  float shade = mix(dice(vec2(layer, 3.0)), dice(vec2(layer + 1.0, 3.0)), next);
  float warmth = mix(dice(vec2(layer, 7.0)), dice(vec2(layer + 1.0, 7.0)), next);

  // Some edges between layers catch the light. The fade keeps them thin lines
  // where the hills are flat, instead of wide blurry patches.
  float edge = min(within, 1.0 - within) / slope;
  float edgeLuck = dice(vec2(within > 0.5 ? layer + 1.0 : layer, 9.0));
  float seam = exp(-edge * edge * 0.8) * smoothstep(0.45, 0.95, edgeLuck);

  // A few layers are made of even finer hairlines.
  float hairs = 3.0 + floor(shade * 3.0);
  float hair = abs(fract(within * hairs) - 0.5) / hairs / slope;
  float hairline = exp(-hair * hair * 1.4) * step(0.58, dice(vec2(layer, 21.0)));

  vec3 color = mix(uDustDeep, uDustLight, shade * 0.75 + within * (1.0 - next) * 0.25);
  color = mix(color, color.rrb * vec3(1.35, 0.62, 0.62), warmth * warmth * 0.55);
  // No fine lines close to the lens. The rings of light need that room.
  float detail = smoothstep(0.45, 0.02, slope) * smoothstep(0.35, 0.05, bend);
  vec3 lines = uDustSeam * (seam * 0.5 + hairline * 0.16) * detail;
  return (color * (0.22 + 0.78 * cloud) + lines * cloud * cloud) * uDust;
}

// ---- Stars ----

vec3 starColor(float pick)
{
  vec3 color = mix(EMBER, GOLD, smoothstep(0.05, 0.16, pick));
  color = mix(color, IVORY, smoothstep(0.24, 0.42, pick));
  return mix(color, ICE, smoothstep(0.55, 0.85, pick));
}

// One soft dot. "outward" and "squeeze" say how the lens pulls it out of shape.
float dot_(vec2 offset, float size, vec2 outward, vec2 squeeze)
{
  vec2 turned = vec2(dot(offset, outward), offset.x * outward.y - offset.y * outward.x);
  // Never thinner than about a pixel, or it would flicker. It gets dimmer instead.
  vec2 radius = sqrt(vec2(size * size) + 0.42 * squeeze * squeeze);
  vec2 q = turned / radius;
  return exp(-dot(q, q)) * size * size / (radius.x * radius.y);
}

// The sky is cut into square cells. Each cell holds one star, or none.
vec3 starLayer(vec2 sky, float cell, float seed, float chance, float size, vec2 outward, vec2 squeeze)
{
  vec2 grid = sky / cell;
  grid.x += dice(vec2(floor(grid.y), seed)) * 9.0;   // so the cells never line up
  vec2 id = floor(grid);
  vec4 luck = dice4(id + seed);
  if (luck.w > chance) return vec3(0.0);

  float rank = luck.w / chance;             // 0 is the rare bright one
  float bright = 0.22 + 0.78 * pow(1.0 - rank, 3.0);
  vec2 place = 0.16 + 0.68 * luck.xy;
  vec2 inCell = grid - id;
  vec2 toEdge = min(inCell, 1.0 - inCell);
  float whole = smoothstep(0.0, 0.15, min(toEdge.x, toEdge.y));   // nothing is cut off at an edge
  vec2 offset = (inCell - place) * cell;
  float shimmer = 1.0 + uTwinkle * 0.4 * sin(uTime * (0.5 + 1.7 * luck.z) + luck.x * 43.0);
  float radius = size * (0.62 + 0.55 * bright);
  float light = dot_(offset, radius, outward, squeeze);
  float halo = dot_(offset, radius * 4.2, outward, squeeze) * 0.1 * bright;
  return starColor(fract(luck.z * 7.0 + luck.y)) * (light + halo) * bright * shimmer * whole;
}

vec3 namedStars(vec2 sky, vec2 outward, vec2 squeeze)
{
  vec3 sum = vec3(0.0);
  for (int i = 0; i < ${MOST_LAMPS}; i++)
  {
    vec4 lamp = uLamp[i];
    vec2 offset = sky - lamp.xy;
    // Skip lamps that are off or too far away to see. This keeps the sky cheap.
    if (lamp.w <= 0.0 || dot(offset, offset) > 900.0 * lamp.z * lamp.z) continue;
    float light = dot_(offset, lamp.z, outward, squeeze) * 1.5
      + dot_(offset, lamp.z * 3.2, outward, squeeze) * 0.3
      + dot_(offset, lamp.z * 9.0, outward, squeeze) * 0.09;
    sum += (uLampColor[i] + vec3(0.25) * dot_(offset, lamp.z * 0.7, outward, squeeze)) * light * lamp.w;
  }
  return sum;
}

// ---- Captured light: thin, broken rings around the dark, like a hollow geode ----

vec3 capturedLight(float distance, vec2 outward)
{
  const float REACH = 0.85;
  // A small dark circle has room for a few rings. The closer you get, the more you see.
  float rings = mix(5.0, 13.0, smoothstep(20.0, 230.0, uDark));
  float t = (distance - uDark) / (uDark * REACH);   // 0 at the rim, 1 where it ends
  if (t < -0.02 || t > 1.0) return vec3(0.0);
  t = max(t, 0.0);

  // Perfectly round at the rim, more and more wavy further out.
  float wave = (hills(outward * 1.4 + 5.0) - 0.5) * 2.6 + (hills(outward * 3.6 + 9.0) - 0.5) * 0.9;
  float count = rings * pow(t, 0.66) + wave * t;
  float ring = floor(count);
  float within = count - ring - 0.5;
  // How many pixels one ring takes up here, so lines keep the same thickness.
  float pixels = uDark * REACH / (rings * 0.66 * pow(max(t, 0.012), -0.34));

  vec4 luck = dice4(vec2(ring, 5.0));
  float drift = uTwinkle * uTime * (luck.x - 0.5) * 0.05;
  vec2 along = vec2(outward.x * cos(drift) - outward.y * sin(drift), outward.x * sin(drift) + outward.y * cos(drift));
  float broken = hills(along * (0.9 + 1.5 * luck.y) + luck.zw * 30.0);
  float bright = smoothstep(0.44, 0.78, broken);

  float off = abs(within) * pixels;
  float thick = 0.7 + 1.5 * luck.z * bright;
  float line = exp(-(off * off) / (thick * thick));
  float glow = exp(-off / 5.0) * 0.16;

  vec3 color = luck.w < 0.36 ? EMBER : (luck.w < 0.66 ? GOLD : ICE);
  float fade = pow(1.0 - t, 1.3);
  vec3 sum = color * (line + glow) * bright * fade * smoothstep(3.0, 9.0, pixels);

  // The innermost ring: one hair-thin line that is never quite the same brightness.
  float rim = distance - uDark - 1.5;
  float rimLight = 0.25 + 0.75 * smoothstep(0.35, 0.75, hills(outward * 1.7 + 63.0));
  return sum + mix(ICE, IVORY, 0.5) * exp(-rim * rim / 1.6) * rimLight * 0.7;
}

// ---- One pixel ----

void main()
{
  // Texture coordinates start at the bottom left, screen pixels at the top left.
  vec2 pixel = vec2(outTexCoord.x, 1.0 - outTexCoord.y) * uSize;
  vec2 fromLens = pixel - uLensCenter;
  float r = max(length(fromLens), 0.01);
  vec2 outward = fromLens / r;

  // Inside the dark circle there is only a faint mirror image of the rim, like
  // in a still pond. Once it opens, you look straight through instead.
  float inside = smoothstep(uDark + 0.8, uDark - 0.8, r) * step(0.5, uDark);
  float deep = max(uDark - r, 0.0);
  float distance = r;
  float light = 1.0;
  if (inside > 0.0)
  {
    float within = uOpen;
    if (uOpen <= 0.0)
    {
      distance = r + 2.0 * deep;
      within = uPond * exp(-deep / (uDark * 0.13));
    }
    light = mix(1.0, within, inside);
  }

  // The lens itself. logic/lens.ts does the same thing backwards.
  float bend = uRing * uRing / (distance * distance);
  vec2 sky = uLensCenter + outward * distance * (1.0 - bend);
  vec2 squeeze = vec2(1.0 + bend, abs(1.0 - bend));

  // On the way to a planet the whole sky is pulled sideways into long trails.
  if (uStretch > 1.0)
  {
    sky.x = uSize.x * 0.5 + (sky.x - uSize.x * 0.5) / uStretch;
    outward = vec2(1.0, 0.0);
    squeeze = vec2(1.0 / uStretch, 1.0);
  }

  vec2 far = sky + uScroll * 0.6;
  vec2 near = sky + uScroll;

  float cloud;
  vec3 color = agateDust(far, bend, cloud) / (1.0 + 0.06 * bend * bend);
  float crowd = 0.55 + 0.75 * cloud;
  vec3 stars = starLayer(far, 13.0, 11.0, 0.40 * crowd, 0.66, outward, squeeze) * 0.75
    + starLayer(far, 39.0, 57.0, 0.60 * crowd, 1.0, outward, squeeze) * 1.25
    + starLayer(near, 118.0, 93.0, 0.62 * crowd, 1.65, outward, squeeze) * 1.8
    + starLayer(near, 340.0, 31.0, 0.62, 2.5, outward, squeeze) * 2.0;
  // Pulling the sky apart leaves gaps between the trails. Extra rows fill them.
  if (uStretch > 1.0)
  {
    float speed = smoothstep(2.0, 16.0, uStretch);
    stars += (starLayer(near, 8.0, 71.0, 0.55, 0.8, outward, squeeze) * 0.9
      + starLayer(near * 1.3, 19.0, 83.0, 0.6, 1.1, outward, squeeze) * 1.7) * speed;
  }
  color += stars * uStars;
  color += namedStars(near, outward, squeeze);

  if (uCaptured > 0.0) color += capturedLight(distance, vec2(fromLens / r)) * uCaptured;

  color = color * light + mix(NIGHT, DEEPEST, inside * (1.0 - uOpen));

  // Squash very bright light softly instead of cutting it off, then add a
  // little print grain. The grain also hides steps in the dark gradients.
  color = 1.0 - exp(-color * 1.15);
  color += (dice(pixel + 0.5) - 0.5) * 0.02;
  gl_FragColor = vec4(color, 1.0);
}
`;
