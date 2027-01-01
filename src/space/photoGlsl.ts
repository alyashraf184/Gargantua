/**
 * What the two pictures that look like photos have in common: the opening, and the flight at
 * warp speed. Both need the hills of noiseGlsl.ts before them.
 */

export const PHOTO_SKY = `
// Hills on hills on hills.
float clouds2(vec2 p)
{
  return hills(p) * 0.5 + hills(p * 2.1 + 7.3) * 0.28 + hills(p * 4.5 + 1.9) * 0.15 + hills(p * 9.2 + 4.1) * 0.07;
}

// ---- The sky behind everything ----

// One star per cell, or none. Out here there is no air, so no star twinkles.
vec3 starLayer(vec2 sky, float cell, float seed, float chance, float size)
{
  vec2 grid = sky / cell;
  vec2 id = floor(grid);
  vec4 luck = dice4(id + seed);
  if (luck.w > chance) return vec3(0.0);
  float rank = luck.w / chance;
  float bright = 0.10 + 0.90 * pow(1.0 - rank, 5.0);
  vec2 offset = (grid - id - 0.18 - 0.64 * luck.xy) * cell;
  float d = dot(offset, offset);
  float radius = size * (0.7 + 0.5 * bright);
  float light = exp(-d / (radius * radius)) + 0.05 * bright * exp(-d / (radius * radius * 22.0));
  vec3 color = mix(vec3(1.0, 0.72, 0.52), vec3(0.78, 0.87, 1.0), smoothstep(0.1, 0.9, luck.z));
  return color * light * bright;
}

vec3 deepSky(vec2 sky)
{
  // Our own galaxy from the inside: a bright band, with dark dust in front of it.
  vec2 q = vec2(dot(sky, vec2(0.90, 0.44)), dot(sky, vec2(-0.44, 0.90)));
  float across = (q.y + 70.0 + (hills(q * 0.0018 + 3.0) - 0.5) * 240.0) / 215.0;
  float band = exp(-across * across);
  float clumps = clouds2(q * 0.0046);
  float dust = smoothstep(0.44, 0.66, clouds2(q * vec2(0.0034, 0.0078) + 19.0)) * exp(-across * across * 2.6);
  vec3 color = mix(vec3(0.050, 0.054, 0.125), vec3(0.235, 0.165, 0.160), smoothstep(0.20, 0.66, band * clumps));
  color *= band * (0.08 + 1.15 * clumps) * (1.0 - 0.92 * dust);
  color += vec3(0.0035, 0.0035, 0.0075);

  float crowd = 0.5 + 1.5 * band * (1.0 - dust);
  vec3 stars = starLayer(sky, 5.0, 11.0, 0.34 * crowd, 0.55) * 0.55
    + starLayer(sky + 31.0, 12.0, 57.0, 0.42 * crowd, 0.66) * 0.9
    + starLayer(sky + 77.0, 41.0, 93.0, 0.45, 0.95) * 1.3
    + starLayer(sky + 13.0, 173.0, 31.0, 0.55, 1.35) * 1.9;
  return color + stars;
}
`;

export const PHOTO_GROUND = `
// ---- The ground of a planet ----

// How high the ground is, from 0 to 1. Details that are smaller than a pixel are left out.
float ground(vec3 q, float pixel)
{
  float sum = 0.0;
  float weight = 0.5;
  float total = 0.0;
  float often = 1.7;
  vec3 warp = vec3(hills3(q * 1.3 + 5.0), hills3(q * 1.3 + 11.0), 0.5) - 0.5;
  vec3 p = q + warp * 0.55;
  for (int i = 0; i < 6; i++)
  {
    float seen = smoothstep(0.55, 0.16, often * pixel);
    if (seen > 0.0) sum += (hills3(p * often + float(i) * 3.7) - 0.5) * weight * seen;
    total += weight;
    weight *= 0.56;
    often *= 2.25;
  }
  return 0.5 + sum / total * 1.9;
}
`;
