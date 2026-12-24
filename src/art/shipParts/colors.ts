import type { Pen } from '../paintTexture';

/** Colors from one end to the other: [position from 0 to 1, color]. */
type Stops = readonly (readonly [number, string])[];

/** The colors that all human-made things in the game share. */
export const KIT = {
  outline: '#2b1a2e',
  white: '#f4e9d8',
  shade: '#c3aeab',
  trim: '#e79a4b',
  teal: '#2fae9f',
  lamp: '#8ff5e2',
} as const;

/** Brass and teal metal, from the dark side to the lit side. */
export const BRASS: Stops = [
  [0, '#6b3a34'], [0.3, '#b06a3b'], [0.62, '#f6c07a'], [0.78, KIT.trim], [1, '#8a4e36'],
];
export const TEAL: Stops = [
  [0, '#14505a'], [0.35, '#1f7f7d'], [0.68, '#6fdac9'], [0.85, KIT.teal], [1, '#196066'],
];

/** Fill a gradient with its colors. */
export function fade(gradient: CanvasGradient, stops: Stops): CanvasGradient {
  for (const [at, color] of stops) gradient.addColorStop(at, color);
  return gradient;
}

/** The dark line around every part. */
export function outline(pen: Pen, width = 1): void {
  pen.strokeStyle = KIT.outline;
  pen.lineWidth = width;
  pen.stroke();
}
