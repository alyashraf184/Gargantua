import { NOISE_2D, NOISE_3D } from '../noiseGlsl';

/** The opening shows this many planets. */
export const WORLD_COUNT = 9;

/**
 * The picture of the opening. For every pixel, a ray flies out of the camera, and we look what
 * it hits first: the ground of a planet, the thin air above it, the star, or nothing at all.
 * So everything gets its right size, shadow and place by itself, as in a real photo.
 *
 * It is made to look like a photo on purpose: the rest of the game is a picture book, and
 * this is the one moment that somebody really lived through.
 */
export const VOYAGE_GLSL = `
#pragma phaserTemplate(shaderName)
precision highp float;

varying vec2 outTexCoord;

uniform vec2 uSize;
uniform float uLens;
uniform float uTime;
uniform vec2 uTurned;                    // how far the sky has moved, because the camera has turned
uniform float uStars;
uniform float uExposure;
uniform float uBlack;

uniform vec4 uWorld[${WORLD_COUNT}];     // the middle of a planet, seen from the camera, and its radius
uniform vec4 uLight[${WORLD_COUNT}];     // which way its star is, and how bright it is
uniform vec3 uLow[${WORLD_COUNT}];       // three colors of the ground
uniform vec3 uMid[${WORLD_COUNT}];
uniform vec3 uHigh[${WORLD_COUNT}];
uniform vec3 uAir[${WORLD_COUNT}];
uniform vec4 uKind[${WORLD_COUNT}];      // a number of its own, stripes, clouds, and glowing cracks
uniform vec4 uLamp[${WORLD_COUNT}];      // the lights of Lima: place in the picture, size, and brightness

uniform vec3 uSun;                       // place in the picture, and radius
uniform vec2 uSunLight;                  // brightness of the disc, and of the glare around it
uniform vec3 uGlare;                     // the middle of the part that nothing hides, and its size

const vec3 STAR_GLOW = vec3(1.0, 0.44, 0.18);
const vec3 STAR_CORE = vec3(1.0, 0.66, 0.37);
const vec3 LAMP_GLOW = vec3(1.0, 0.66, 0.30);

${NOISE_2D}
${NOISE_3D}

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

void main()
{
  vec2 pixel = vec2(outTexCoord.x, 1.0 - outTexCoord.y) * uSize;
  vec3 ray = normalize(vec3(pixel - uSize * 0.5, uLens));

  vec3 color = deepSky(pixel + uTurned) * uStars;

  // ---- The star: a disc that is too bright for any camera ----
  vec2 fromSun = pixel - uSun.xy;
  float away = length(fromSun);
  float soft = 1.0 + uSun.z * 0.022;
  float disc = smoothstep(uSun.z + soft, uSun.z - soft, away);
  if (uSunLight.x > 0.0 && disc > 0.0)
  {
    float edge = sqrt(max(1.0 - away * away / (uSun.z * uSun.z), 0.0));
    float boiling = hills(fromSun * 0.055 + uTime * 0.05) * 0.6 + hills(fromSun * 0.14 - uTime * 0.07) * 0.4;
    vec3 fire = mix(STAR_GLOW * 1.15, STAR_CORE * 2.1, pow(edge, 0.8)) * (0.74 + 0.52 * boiling);
    color = mix(color, fire, disc * uSunLight.x);
  }

  // ---- What does the ray hit first? ----
  float near = 1.0e9;
  float cover = 0.0;
  vec3 middle = vec3(0.0);
  float radius = 1.0;
  vec4 star = vec4(0.0);
  vec3 low = vec3(0.0);
  vec3 mid = vec3(0.0);
  vec3 high = vec3(0.0);
  vec3 sky = vec3(0.0);
  vec4 kind = vec4(0.0);
  vec3 air = vec3(0.0);
  for (int i = 0; i < ${WORLD_COUNT}; i++)
  {
    vec3 c = uWorld[i].xyz;
    float r = uWorld[i].w;
    float along = dot(ray, c);
    if (along <= 0.0) continue;
    vec3 closest = ray * along - c;
    float p = length(closest);
    float dot_ = along / uLens;                  // how big one pixel is over there
    float outside = p - r;
    float thick = max(r * 0.0058, dot_ * 0.9);   // the air is as thin as the skin of an apple
    if (outside > thick * 9.0) continue;

    // The air shines most where the light of the star comes straight through it.
    float sunny = smoothstep(-0.22, 0.30, dot(closest / max(p, 0.0001), uLight[i].xyz));
    float through = pow(max(dot(ray, uLight[i].xyz), 0.0), 9.0);
    float height = max(outside, 0.0) / thick;
    float dense = exp(-height * 0.72) * smoothstep(-2.6 * thick, 0.3 * thick, outside);
    // Close to the ground the light has to go through the most air, and only red is left of it.
    vec3 dawn = mix(vec3(1.0, 0.36, 0.11), vec3(1.0, 0.66, 0.46), smoothstep(0.0, 1.3, height));
    dawn = mix(dawn, uAir[i], smoothstep(1.0, 3.6, height));
    dawn = mix(uAir[i] * 0.8, dawn, smoothstep(0.02, 0.5, through));
    air += dawn * dense * sunny * (0.24 + 2.3 * through) * uLight[i].w;

    if (p < r + dot_)
    {
      float t = along - sqrt(max(r * r - p * p, 0.0));
      if (t < near)
      {
        near = t;
        cover = smoothstep(r + dot_ * 0.7, r - dot_ * 0.7, p);
        middle = c;
        radius = r;
        star = uLight[i];
        low = uLow[i];
        mid = uMid[i];
        high = uHigh[i];
        sky = uAir[i];
        kind = uKind[i];
      }
    }
  }

  if (cover > 0.0)
  {
    vec3 normal = normalize(ray * near - middle);
    float facing = max(dot(normal, -ray), 0.0);
    float day = dot(normal, star.xyz);
    vec3 lit = vec3(0.0022, 0.0020, 0.0038);     // the night is never completely black

    float size = near / uLens / radius / max(facing, 0.12);
    float turn = uTime * 0.006 + kind.x;
    vec3 spot = vec3(normal.x * cos(turn) - normal.z * sin(turn), normal.y, normal.x * sin(turn) + normal.z * cos(turn));
    vec3 striped = vec3(spot.x * 0.55, spot.y * 3.4, spot.z * 0.55);
    vec3 q = mix(spot, striped, kind.y) + kind.x;

    if (day > -0.16 || kind.w > 0.0)
    {
      float h = ground(q, size);
      // Look a little further toward the star. If the ground is higher there, we are in its shadow.
      vec3 toward = normalize(star.xyz - normal * day + 0.0001);
      float further = ground(q + mix(toward, toward * vec3(0.55, 3.4, 0.55), kind.y) * max(size * 2.5, 0.012), size);
      float slope = (h - further) * (1.0 - 0.75 * kind.y);

      vec3 stone = mix(low, mid, smoothstep(0.28, 0.52, h));
      stone = mix(stone, high, smoothstep(0.50, 0.80, h));
      float veil = smoothstep(0.50, 0.74, hills3(q * 2.6 + vec3(uTime * 0.004, 31.0, 0.0) + h * 0.8) * 0.66 + hills3(q * 7.0 + 17.0) * 0.34) * kind.z;
      stone = mix(stone, mix(high, vec3(0.95, 0.92, 0.90), 0.55), veil * 0.85);

      float light = max(day + slope * 5.5 * (1.0 - veil * 0.6), 0.0) * smoothstep(-0.10, 0.10, day);
      vec3 low_sun = mix(vec3(1.0, 0.42, 0.20), vec3(1.0, 0.95, 0.89), smoothstep(0.02, 0.42, day));
      lit += stone * low_sun * light * 2.0 * star.w;

      // Cracks full of lava shine by themselves, also at night.
      float crack = exp(-abs(h - 0.47) * 46.0) + 0.5 * exp(-abs(further - 0.60) * 60.0);
      lit += vec3(1.0, 0.33, 0.06) * crack * kind.w * (0.25 + 0.75 * star.w);
      lit += sky * pow(1.0 - facing, 3.0) * smoothstep(-0.12, 0.45, day) * 0.75 * star.w;
    }
    color = mix(color, lit, cover);
  }
  color += air;

  // ---- What the star does to the glass of the camera ----
  float glare = uSunLight.y;
  if (glare > 0.0)
  {
    float size = max(uGlare.z, 2.0);
    fromSun = pixel - uGlare.xy;
    away = length(fromSun);
    float near_ = 1.0 / (0.55 + away / size);
    vec3 halo = STAR_GLOW * (0.80 * pow(near_, 2.6) + 0.30 * exp(-away / (size * 1.9)) + 0.15 * exp(-away / (size * 6.0 + 50.0)));
    // A few soft rays, never the same length.
    vec2 outward = fromSun / max(away, 0.001);
    float rays = hills(outward * 5.2 + uTime * 0.016) * hills(outward * 13.0 - uTime * 0.03);
    halo *= 0.82 + 0.72 * rays;
    halo += STAR_GLOW * 0.14 * exp(-abs(fromSun.y) / (1.0 + size * 0.03)) * exp(-abs(fromSun.x) / (size * 4.0 + 40.0));
    // Light that bounces between the lenses ends up on the other side of the picture.
    vec2 across = uSize * 0.5 - uSun.xy;
    for (int k = 0; k < 3; k++)
    {
      float f = float(k);
      float ring = length(pixel - uSize * 0.5 - across * (0.45 + 0.52 * f)) / (18.0 + 31.0 * f);
      halo += mix(vec3(0.9, 0.35, 0.2), vec3(0.25, 0.5, 0.6), f * 0.5) * (smoothstep(1.0, 0.86, ring) * 0.35 + smoothstep(0.16, 0.0, abs(ring - 0.94)) * 0.4) * 0.045 * min(size / 40.0, 1.0);
    }
    color += halo * glare;
  }

  // ---- The lights of Lima ----
  for (int i = 0; i < ${WORLD_COUNT}; i++)
  {
    vec4 lamp = uLamp[i];
    if (lamp.w <= 0.0) continue;
    vec2 o = pixel - lamp.xy;
    float d = dot(o, o) / (lamp.z * lamp.z);
    if (d > 900.0) continue;
    float soft = 1.0 - sqrt(d) / 30.0;
    soft *= soft;
    color += (vec3(1.0, 0.95, 0.84) * exp(-d * 1.5) * 2.2
      + LAMP_GLOW * (0.62 / (1.0 + d * 0.9) + 0.07 * soft)
      + LAMP_GLOW * 0.5 * exp(-abs(o.y) / (lamp.z * 0.28)) * exp(-abs(o.x) / (lamp.z * 4.6))) * lamp.w * soft;
  }

  // ---- The film ----
  color = 1.0 - exp(-color * uExposure);
  vec2 corner = (pixel / uSize - 0.5) * vec2(1.0, 0.82);
  color *= 1.0 - 0.62 * smoothstep(0.18, 0.62, dot(corner, corner) * 1.9);
  color += (dice(pixel + fract(uTime) * 61.0) - 0.5) * 0.028;
  gl_FragColor = vec4(max(color, 0.0) * (1.0 - uBlack), 1.0);
}
`;
