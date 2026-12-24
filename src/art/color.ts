/** Red, green and blue, each from 0 to 255. */
export type Rgb = readonly [red: number, green: number, blue: number];

/** Reads a web color such as "#ff8800". */
export function rgb(hex: string): Rgb {
  return numberToRgb(Number.parseInt(hex.slice(1), 16));
}

/** For canvas drawing. */
export function css(color: Rgb, opacity = 1): string {
  const [red, green, blue] = color.map(Math.round);
  return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
}

/** For Phaser, which wants one number, such as 0xff8800. */
export function colorNumber(color: Rgb): number {
  const [red, green, blue] = color.map(Math.round);
  return (red << 16) | (green << 8) | blue;
}

/** The other way around: Phaser's one number back into three. */
export function numberToRgb(color: number): Rgb {
  return [(color >> 16) & 255, (color >> 8) & 255, color & 255];
}

/**
 * Blends two colors the way our eyes see them. Blending plain red, green and
 * blue values makes muddy grays in the middle. This method, called Oklab,
 * keeps the colors in between clean.
 */
export function mixColors(from: Rgb, to: Rgb, t: number): Rgb {
  if (t <= 0) return from;
  if (t >= 1) return to;
  const a = toOklab(from);
  const b = toOklab(to);
  return fromOklab([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
}

/** A color somewhere along a list of colors. t runs from 0 to 1. */
export function alongColors(colors: readonly Rgb[], t: number): Rgb {
  const place = Math.min(0.999999, Math.max(0, t)) * (colors.length - 1);
  const index = Math.floor(place);
  return mixColors(colors[index], colors[index + 1], place - index);
}

type Triple = readonly [number, number, number];

function toOklab([red, green, blue]: Rgb): Triple {
  const r = toLight(red);
  const g = toLight(green);
  const b = toLight(blue);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function fromOklab([lightness, a, b]: Triple): Rgb {
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    toScreen(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    toScreen(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    toScreen(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ];
}

/** Screens store brightness on a curve. These two undo and redo that curve. */
function toLight(value: number): number {
  const v = value / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

function toScreen(light: number): number {
  const v = light <= 0.0031308 ? light * 12.92 : 1.055 * light ** (1 / 2.4) - 0.055;
  return Math.min(255, Math.max(0, v * 255));
}
