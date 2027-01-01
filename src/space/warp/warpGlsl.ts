import { NOISE_2D, NOISE_3D } from '../noiseGlsl';
import { PHOTO_GROUND, PHOTO_SKY } from '../photoGlsl';

export const SUN_COUNT = 4;

/**
 * The flight at warp speed. Every star is a real point in space that we fly past. The camera
 * needs a moment for each photo, so the faster we get, the longer are the lines that the stars
 * draw. Ahead of us all light turns blue, and behind us it turns red. That part is real physics:
 * the same happens to the sound of a car that races past you.
 */
export const WARP_GLSL = `
#pragma phaserTemplate(shaderName)
precision highp float;

varying vec2 outTexCoord;

uniform vec2 uSize;
uniform float uLens;
uniform float uTime;
uniform vec2 uAhead;                 // the point that everything comes from
uniform float uRoll;
uniform vec2 uBend;                  // the way ahead is curved: how far its end has moved aside
uniform float uDepth;                // how far we have flown
uniform float uStreak;               // how long a star is drawn out
uniform float uSpeed;
uniform float uSky;
uniform float uCore;
uniform float uTunnel;
uniform float uFlash;
uniform vec2 uRing;                  // radius and brightness
uniform float uBubble;
uniform float uPop;                  // the bubble gets bigger when it bursts
uniform vec3 uTintA;                 // the colors of the walls of light
uniform vec3 uTintB;
uniform vec4 uSun[${SUN_COUNT}];     // place, radius, and brightness
uniform vec3 uSunColor[${SUN_COUNT}];

uniform vec4 uPlanet;                // place, radius, and brightness
uniform vec3 uLow;
uniform vec3 uMid;
uniform vec3 uHigh;
uniform vec3 uAir;
uniform vec4 uKind;                  // a number of its own, stripes, clouds, and glowing cracks
uniform vec3 uLight;                 // which way the sun of the planet is

const float TAU = 6.2831853;

${NOISE_2D}
${NOISE_3D}
${PHOTO_SKY}
${PHOTO_GROUND}

// Stars at one distance from our way. Every slice of the circle has one of them after the other.
vec3 flyPast(float r, float angle, float seed, float slices, float aside, float every)
{
  float slice = (angle / TAU + 0.5) * slices;
  float own = floor(slice);
  float shift = dice(vec2(own, seed));
  float z = uLens * aside / max(r, 0.5);                 // how deep this pixel looks at that distance
  float way = (z + uDepth) / every + shift * 7.0;
  float id = floor(way);
  float behind = (way - id) * every;                     // how far behind its star we are
  float toTail = max(behind - uStreak, 0.0);
  float toNext = every - behind;
  if (toNext < toTail) id += 1.0;
  float perDepth = r / z;
  float along = min(toTail, toNext) * perDepth;
  vec4 luck = dice4(vec2(own + seed * 17.0, id));
  float across = (slice - own - 0.22 - 0.56 * luck.x) * TAU * r / slices;

  float wide = (0.62 + 0.0016 * r) * (0.65 + 0.75 * luck.y * luck.y);
  float light = exp(-(along * along + across * across) / (wide * wide));
  light += 0.10 * luck.y * exp(-(along * along + across * across) / (wide * wide * 16.0));
  // The head of a line is brighter than its tail.
  float tail = uStreak > 0.05 ? clamp(behind / uStreak, 0.0, 1.0) : 0.0;
  light *= mix(1.0, 0.25, tail * step(behind, uStreak + 0.01));
  light *= smoothstep(95.0, 22.0, z) * (0.16 + 1.2 * luck.z * luck.z * luck.z);

  vec3 color = mix(vec3(1.0, 0.76, 0.56), vec3(0.72, 0.84, 1.0), smoothstep(0.15, 0.7, luck.w));
  vec3 ahead = mix(vec3(0.55, 0.74, 1.0), vec3(1.0, 0.62, 0.42), smoothstep(110.0, 760.0, r));
  return mix(color, ahead * 1.25, 0.72 * uSpeed) * light;
}

// The walls of the tunnel: long threads of light, drawn out by the speed.
vec3 walls(float r, vec2 outward)
{
  float z = 1750.0 / max(r, 6.0);
  float soft = smoothstep(14.0, 150.0, r);
  float broad = hills3(vec3(outward * 1.5, z * 0.05 + uDepth * 0.020));
  float threads = hills3(vec3(outward * 5.2, z * 0.06 + uDepth * 0.034) + 9.0) * 0.55
    + hills3(vec3(outward * 14.0, z * 0.05 + uDepth * 0.046) + 31.0) * 0.30
    + hills3(vec3(outward * 37.0, z * 0.04 + uDepth * 0.060) + 57.0) * 0.20;
  float curtain = smoothstep(0.32, 0.70, broad);
  // Behind the near walls there are others, farther away and slower.
  float back = hills3(vec3(outward * 2.6 + 7.0, z * 0.11 + uDepth * 0.011));
  float bright = pow(smoothstep(0.38, 0.82, threads), 1.5) * (0.30 + 2.1 * curtain) + 0.20 * curtain + 0.34 * pow(smoothstep(0.45, 0.85, back), 2.0);
  float tone = smoothstep(0.30, 0.70, hills3(vec3(outward * 1.1 + 4.0, z * 0.03 + uDepth * 0.012)));
  vec3 color = mix(uTintA, uTintB, tone);
  // Ahead, everything is pushed together and gets bluer.
  color = mix(color, vec3(0.42, 0.62, 1.0), 0.55 * smoothstep(330.0, 40.0, r));
  return color * bright * soft;
}

// The sun of a planet, too bright for any camera. While we race, its light is drawn out, too.
vec3 sunGlare(vec2 pixel, vec4 sun, vec3 tint)
{
  vec2 o = pixel - sun.xy;
  vec2 way = sun.xy - uAhead;
  float far = length(way);
  way = far > 1.0 ? way / far : vec2(1.0, 0.0);
  float size = max(sun.z, 1.2);
  float away = length(o);
  vec3 light = vec3(0.0);

  // The ball itself: boiling, and darker and redder at its edge.
  float soft = 0.9 + size * 0.02;
  float disc = smoothstep(size + soft, size - soft, away);
  if (disc > 0.0)
  {
    float rim = sqrt(max(1.0 - away * away / (size * size), 0.0));
    vec2 on = o / size;
    float boiling = hills(on * (2.6 + 1.2 * (1.0 - rim)) + uTime * 0.25) * 0.55 + hills(on * 8.5 - uTime * 0.35) * 0.30 + hills(on * 21.0 + 5.0) * 0.15;
    vec3 fire = mix(tint * tint * 1.3, tint * 2.6 + vec3(0.42, 0.24, 0.07), pow(rim, 0.85));
    light += fire * (0.30 + 1.30 * boiling) * disc;
  }

  // The glow around it. Its far side is drawn out into a long tail by our speed.
  float ahead_ = dot(o, way);
  float across = dot(o, vec2(-way.y, way.x));
  float drawn = ahead_ > 0.0 ? 1.0 + 1.6 * uSpeed : 1.0 + 4.2 * uSpeed;
  float glow = length(vec2(ahead_ / drawn, across));
  float near = 1.0 / (0.62 + glow / size);
  float flames = 0.72 + 0.56 * hills(normalize(o + 0.001) * 4.5 + vec2(uTime * 0.3, 0.0));
  light += tint * (1.25 * pow(near, 2.7) * flames + 0.26 * exp(-glow / (size * 1.8)) + 0.075 * exp(-glow / (size * 4.5 + 60.0))) * (1.0 - 0.75 * disc);
  // A thin line of light through its middle, as in every film.
  light += tint * 0.22 * exp(-abs(o.y) / (1.0 + size * 0.035)) * exp(-abs(o.x) / (size * 4.0 + 50.0));
  return light * sun.w;
}

void main()
{
  vec2 pixel = vec2(outTexCoord.x, 1.0 - outTexCoord.y) * uSize;
  vec2 o = pixel - uAhead;
  float c = cos(uRoll);
  float s = sin(uRoll);
  o = vec2(o.x * c - o.y * s, o.x * s + o.y * c);
  // What is far away has moved with the curve, and what is next to us has not.
  o -= uBend * exp(-dot(o, o) / 62000.0);
  float r = length(o);

  // The ship flies inside of a bubble. Its edge bends the light, like the edge of a lens.
  float edge = (r - 300.0 * uPop) / 74.0;
  float lens = exp(-edge * edge);
  r = max(r + edge * lens * 46.0 * uBubble, 0.0);
  vec2 outward = length(o) > 0.001 ? normalize(o) : vec2(1.0, 0.0);
  float angle = atan(outward.y, outward.x);

  vec3 color = vec3(0.0);
  if (uSky > 0.002) color += deepSky(outward * r * (1.0 - 0.22 * (1.0 - uSky)) + vec2(210.0, 95.0)) * uSky;

  vec3 stars = flyPast(r, angle, 3.0, 23.0, 0.7, 31.0)
    + flyPast(r, angle, 11.0, 37.0, 1.3, 27.0)
    + flyPast(r, angle, 23.0, 53.0, 2.1, 25.0)
    + flyPast(r, angle, 41.0, 71.0, 3.2, 29.0)
    + flyPast(r, angle, 59.0, 97.0, 4.7, 33.0)
    + flyPast(r, angle, 83.0, 127.0, 6.8, 37.0);
  // Space is not the same everywhere. Sometimes there are many stars, and sometimes it is almost empty.
  float crowd = mix(1.0, 0.35 + 1.1 * smoothstep(0.34, 0.66, hills3(vec3(outward * 1.3 + 2.0, 1500.0 / max(r, 30.0) * 0.05 + uDepth * 0.016))), uSpeed);
  color += stars * (0.9 + 1.5 * uSpeed) * crowd;

  if (uTunnel > 0.002) color += walls(r, outward) * uTunnel;

  // All the light from ahead is pushed together into one point.
  vec3 blue = vec3(0.66, 0.82, 1.0);
  color += blue * uCore * (1.5 * exp(-r / 11.0) + 0.55 * exp(-r / 46.0) + 0.17 * exp(-r / 190.0));

  float shimmer = 0.25 + 0.75 * smoothstep(0.3, 0.8, hills(outward * 2.3 + vec2(uTime * 0.7, -uTime * 0.4)));
  // Like the skin of a soap bubble: thin, and never the same color all around.
  vec3 skin = 0.5 + 0.5 * cos(vec3(0.0, 2.1, 4.2) + angle * 2.0 + uTime * 0.8 + edge * 2.6);
  color += mix(blue, skin, 0.45) * (exp(-edge * edge * 9.0) * 0.13 + exp(-edge * edge * 90.0) * 0.16) * shimmer * uBubble;

  float ring = (r - uRing.x) / (10.0 + uRing.x * 0.055);
  color += mix(blue, vec3(0.5, 0.66, 1.0), smoothstep(0.0, 1.4, ring)) * (exp(-ring * ring) * 0.55 + 0.9 * exp(-ring * ring * 26.0)) * uRing.y;
  color += deepSky(outward * (r + ring * 30.0) + 40.0) * exp(-ring * ring) * uRing.y * 2.0;

  for (int i = 0; i < ${SUN_COUNT}; i++)
  {
    if (uSun[i].w > 0.001) color += sunGlare(pixel, uSun[i], uSunColor[i]);
  }

  // ---- The planet ----
  float radius = uPlanet.z;
  if (uPlanet.w > 0.001)
  {
    vec2 p = (pixel - uPlanet.xy) / radius;
    float far = length(p);
    float one = 1.0 / radius;
    float thick = max(0.0088, one * 0.9);
    float outside = far - 1.0;
    float sunny = smoothstep(-0.30, 0.34, dot(p / max(far, 0.0001), normalize(uLight.xy)));
    if (outside < thick * 11.0)
    {
      float cover = smoothstep(one * 0.8, -one * 0.8, outside);
      if (cover > 0.0)
      {
        vec3 normal = vec3(p, -sqrt(max(1.0 - far * far, 0.0)));
        float facing = -normal.z;
        float day = dot(normal, uLight);
        float turn = uTime * 0.010 + uKind.x;
        vec3 spot = vec3(normal.x * cos(turn) - normal.z * sin(turn), normal.y, normal.x * sin(turn) + normal.z * cos(turn));
        vec3 q = mix(spot, vec3(spot.x * 0.55, spot.y * 3.4, spot.z * 0.55), uKind.y) + uKind.x;
        float size = one / max(facing, 0.14);

        float h = ground(q, size);
        vec3 toward = normalize(uLight - normal * day + 0.0001);
        float further = ground(q + mix(toward, toward * vec3(0.55, 3.4, 0.55), uKind.y) * max(size * 2.5, 0.012), size);
        float slope = (h - further) * (1.0 - 0.75 * uKind.y);
        vec3 stone = mix(uLow, uMid, smoothstep(0.28, 0.52, h));
        stone = mix(stone, uHigh, smoothstep(0.50, 0.80, h));
        float veil = smoothstep(0.50, 0.74, hills3(q * 2.6 + vec3(uTime * 0.004, 31.0, 0.0) + h * 0.8) * 0.66 + hills3(q * 7.0 + 17.0) * 0.34) * uKind.z;
        stone = mix(stone, mix(uHigh, vec3(0.95, 0.92, 0.90), 0.55), veil * 0.85);

        float light = max(day + slope * 5.5 * (1.0 - veil * 0.6), 0.0) * smoothstep(-0.10, 0.10, day);
        vec3 low_sun = mix(vec3(1.0, 0.42, 0.20), vec3(1.0, 0.95, 0.89), smoothstep(0.02, 0.42, day));
        vec3 lit = vec3(0.0030, 0.0028, 0.0052) + stone * low_sun * light * 1.9;
        float crack = exp(-abs(h - 0.47) * 46.0) + 0.5 * exp(-abs(further - 0.60) * 60.0);
        lit += vec3(1.0, 0.33, 0.06) * crack * uKind.w;
        lit += uAir * pow(1.0 - facing, 3.0) * smoothstep(-0.14, 0.45, day) * 0.9;
        color = mix(color, lit, cover * uPlanet.w);
      }
      // The air is a thin skin of light on the side of the sun.
      float height = max(outside, 0.0) / thick;
      float dense = exp(-height * 0.62) * smoothstep(-2.8 * thick, 0.3 * thick, outside);
      color += uAir * dense * sunny * 0.85 * uPlanet.w;
    }
  }

  float fromMiddle = length(o);
  color += mix(blue, vec3(1.0), 0.45) * uFlash * (0.05 + 2.4 * exp(-fromMiddle / 62.0) + 0.55 * exp(-fromMiddle / 260.0));

  // ---- The film ----
  color = 1.0 - exp(-color * 1.25);
  vec2 corner = (pixel / uSize - 0.5) * vec2(1.0, 0.82);
  color *= 1.0 - 0.58 * smoothstep(0.18, 0.62, dot(corner, corner) * 1.9);
  color += (dice(pixel + fract(uTime) * 61.0) - 0.5) * 0.026;
  gl_FragColor = vec4(max(color, 0.0), 1.0);
}
`;
