/**
 * Small building blocks for programs that run on the graphics card.
 * All agate in the game starts as "hills": a smooth random landscape that we
 * cut into layers, like the contour lines on a hiking map.
 */

export const NOISE_2D = `
// ---- Dice: numbers that look random but are the same every time ----

float dice(vec2 p)
{
  vec3 q = fract(p.xyx * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

vec2 dice2(vec2 p)
{
  vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}

vec4 dice4(vec2 p)
{
  vec4 q = fract(p.xyxy * vec4(0.1031, 0.1030, 0.0973, 0.1099));
  q += dot(q, q.wzxy + 33.33);
  return fract((q.xxyz + q.yzzw) * q.zywx);
}

// Smooth hills and valleys, roughly between 0 and 1.
float hills(vec2 p)
{
  vec2 cell = floor(p);
  vec2 f = p - cell;
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(dice2(cell) * 2.0 - 1.0, f);
  float b = dot(dice2(cell + vec2(1.0, 0.0)) * 2.0 - 1.0, f - vec2(1.0, 0.0));
  float c = dot(dice2(cell + vec2(0.0, 1.0)) * 2.0 - 1.0, f - vec2(0.0, 1.0));
  float d = dot(dice2(cell + vec2(1.0, 1.0)) * 2.0 - 1.0, f - vec2(1.0, 1.0));
  return 0.5 + 0.72 * mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
`;

/** The same hills, but inside a block of stone. Planets are carved out of it. */
export const NOISE_3D = `
vec3 dice3(vec3 p)
{
  vec3 q = fract(p * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yxz + 33.33);
  return fract((q.xxy + q.yxx) * q.zyx) * 2.0 - 1.0;
}

// Roughly between 0 and 1.
float hills3(vec3 p)
{
  vec3 cell = floor(p);
  vec3 f = p - cell;
  vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  vec2 o = vec2(0.0, 1.0);
  float a = mix(dot(dice3(cell), f), dot(dice3(cell + o.yxx), f - o.yxx), u.x);
  float b = mix(dot(dice3(cell + o.xyx), f - o.xyx), dot(dice3(cell + o.yyx), f - o.yyx), u.x);
  float c = mix(dot(dice3(cell + o.xxy), f - o.xxy), dot(dice3(cell + o.yxy), f - o.yxy), u.x);
  float d = mix(dot(dice3(cell + o.xyy), f - o.xyy), dot(dice3(cell + o.yyy), f - o.yyy), u.x);
  return 0.5 + 0.62 * mix(mix(a, b, u.y), mix(c, d, u.y), u.z);
}
`;
