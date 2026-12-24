import type { Point } from './field';
import { HONEST } from './honest';

/**
 * Draws the explorer in any pose. The feet are at 0, 0 and the explorer looks to
 * the right. All sizes are in pixels.
 */
export interface Pose {
  /** Where in the walking cycle we are, from 0 to 1. One cycle is two steps. */
  step: number;
  /** 0 is standing still, 1 is full speed. */
  pace: number;
  /** 0 with both feet on the ground, 1 in the air. */
  air: number;
  /** -1 shooting up, 1 falling fast. */
  fall: number;
  /** 0 to 1: knees bent, right after a landing. */
  squash: number;
  /** 0 to 1: how much gravity pulls the shoulders down. */
  weight: number;
  /** 0 to 1: the arm holds up the scanner. */
  scan: number;
  /** 0 is standing, 1 is sitting on the ground and looking up. */
  rest: number;
  /** Seconds, for breathing and blinking. */
  time: number;
  /** The scarf, from the neck to its tip. Same coordinates as the body. */
  scarf: readonly Point[];
}

export interface AstronautColors {
  outline: string;
  outlineWidth: number;
  suit: string;
  suitShade: string;
  trim: string;
  pack: string;
  visor: string;
  visorShine: string;
  scarf: string;
  scarfTip: string;
  lamp: string;
  /** Draws net lines over the suit, for Reality View. */
  net?: string;
}

export const PAINTED_SUIT: AstronautColors = {
  outline: '#2b1a2e',
  outlineWidth: 1.6,
  suit: '#fbf2e2',
  suitShade: '#c9b3ac',
  trim: '#e79a4b',
  pack: '#a9939a',
  visor: '#2a1c3b',
  visorShine: '#ffb37a',
  scarf: '#2fae9f',
  scarfTip: '#7fe0cf',
  lamp: '#8ff5e2',
};

/** The explorer is invented too, so Reality View shows only lines. */
export const WIRE_SUIT: AstronautColors = {
  outline: HONEST.edge,
  outlineWidth: 1.3,
  suit: HONEST.background,
  suitShade: HONEST.background,
  trim: HONEST.background,
  pack: HONEST.background,
  visor: HONEST.background,
  visorShine: HONEST.background,
  scarf: HONEST.background,
  scarfTip: HONEST.background,
  lamp: HONEST.edge,
  net: HONEST.net,
};

const THIGH = 8.8;
const SHIN = 8.8;
const HIP_HEIGHT = 18;
/** How high the hips are when sitting. */
const SITTING_HEIGHT = 5.5;

export function drawAstronaut(context: CanvasRenderingContext2D, pose: Pose, colors: AstronautColors): void {
  const lightness = 1 - pose.weight;
  const bounce = -Math.cos(pose.step * 4 * Math.PI) * (0.7 + lightness * 1.3) * pose.pace;
  const breath = Math.sin(pose.time * 1.8) * 0.45 * (1 - pose.pace);
  const grounded = 1 - pose.air;
  const upright = -HIP_HEIGHT + pose.squash * 7 + pose.weight * 1.4 + (bounce + breath) * grounded;
  const hip = upright + (-SITTING_HEIGHT - upright) * pose.rest;
  const lean =
    pose.pace * (0.08 + pose.weight * 0.13) * grounded +
    pose.squash * 0.14 +
    pose.air * 0.06 -
    pose.rest * (0.2 + Math.sin(pose.time * 1.1) * 0.012);

  context.lineCap = 'round';
  context.lineJoin = 'round';

  const frontFoot = footPlace(pose, 0);
  const backFoot = footPlace(pose, 0.5);
  const swing = Math.sin(pose.step * 2 * Math.PI) * 0.75 * pose.pace * grounded;

  drawLeg(context, colors, hip, backFoot, colors.suitShade);
  inBody(context, hip, lean, () => {
    drawArm(context, colors, armAngles(pose, swing), colors.suitShade, false);
    drawPack(context, colors, pose.time);
  });
  drawScarf(context, colors, pose.scarf);
  drawLeg(context, colors, hip, frontFoot, colors.suit);
  inBody(context, hip, lean, () => {
    drawTorso(context, colors);
    drawHelmet(context, colors, pose.rest * -0.16);
    const angles = armAngles(pose, -swing);
    const raised = { upper: -1.25, lower: -1.7 };
    const upper = angles.upper + (raised.upper - angles.upper) * pose.scan;
    const lower = angles.lower + (raised.lower - angles.lower) * pose.scan;
    drawArm(context, colors, { upper, lower }, colors.suit, pose.scan > 0.3);
  });
}

function inBody(context: CanvasRenderingContext2D, hip: number, lean: number, draw: () => void): void {
  context.save();
  context.translate(0, hip);
  context.rotate(lean);
  draw();
  context.restore();
}

/** Where one foot is. The second foot is half a cycle behind the first. */
function footPlace(pose: Pose, offset: number): Point {
  const phase = (pose.step + offset) % 1;
  const reach = 5 + 7 * pose.pace;
  const lift = 5 + (1 - pose.weight) * 4;
  const onGround = phase < 0.58;
  const t = onGround ? phase / 0.58 : (phase - 0.58) / 0.42;
  const walking = onGround
    ? { x: reach * (1 - 2 * t), y: 0 }
    : { x: reach * (2 * t * t * (3 - 2 * t) - 1), y: -lift * Math.sin(Math.PI * t) };

  const isFront = offset === 0;
  const upright = { x: isFront ? 4 : -4.5, y: 0 };
  const standing = blend(upright, { x: isFront ? 12.5 : 16.5, y: 0 }, pose.rest);
  const rising = isFront ? { x: 1, y: -1 } : { x: -7, y: 1 };
  const falling = isFront ? { x: 6, y: -5 } : { x: -5, y: -2 };
  const flying = blend(rising, falling, (pose.fall + 1) / 2);
  return blend(blend(standing, walking, Math.min(1, pose.pace * 3)), flying, pose.air);
}

function armAngles(pose: Pose, swing: number): { upper: number; lower: number } {
  // Angles from hanging straight down. Positive swings backward.
  const floating = 0.5 + pose.fall * 0.6;
  const upper = swing + 0.12 + pose.air * floating * Math.sign(swing || 1);
  const lower = swing - 0.35 - pose.pace * 0.35 - pose.air * 0.3;
  // Sitting, the hands lie on the ground behind the back.
  return {
    upper: upper + (0.85 - upper) * pose.rest,
    lower: lower + (0.5 - lower) * pose.rest,
  };
}

function blend(a: Point, b: Point, t: number): Point {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

/** A thick line with a thin outline around it. */
function limb(
  context: CanvasRenderingContext2D,
  colors: AstronautColors,
  points: readonly Point[],
  width: number,
  color: string,
): void {
  context.beginPath();
  points.forEach(({ x, y }) => context.lineTo(x, y));
  context.lineWidth = width + colors.outlineWidth * 2;
  context.strokeStyle = colors.outline;
  context.stroke();
  context.lineWidth = width;
  context.strokeStyle = color;
  context.stroke();
}

function shape(context: CanvasRenderingContext2D, colors: AstronautColors, fill: string | CanvasGradient): void {
  context.lineWidth = colors.outlineWidth * 2;
  context.strokeStyle = colors.outline;
  context.stroke();
  context.fillStyle = fill;
  context.fill();
}

function drawLeg(
  context: CanvasRenderingContext2D,
  colors: AstronautColors,
  hip: number,
  foot: Point,
  color: string,
): void {
  const ankle = { x: foot.x, y: foot.y - 4 };
  const dx = ankle.x;
  const dy = ankle.y - hip;
  const distance = Math.min(THIGH + SHIN - 0.1, Math.max(4, Math.hypot(dx, dy)));
  // The law of cosines gives the bend of the knee, which always points forward.
  const bend = Math.acos((THIGH ** 2 + distance ** 2 - SHIN ** 2) / (2 * THIGH * distance));
  const angle = Math.atan2(dy, dx) - bend;
  const knee = { x: Math.cos(angle) * THIGH, y: hip + Math.sin(angle) * THIGH };
  limb(context, colors, [{ x: 0, y: hip }, knee, ankle], 6.6, color);

  context.beginPath();
  context.roundRect(foot.x - 4.6, foot.y - 5.4, 11.4, 5.4, [3, 3.4, 1.4, 1.4]);
  shape(context, colors, colors.trim);
}

function drawArm(
  context: CanvasRenderingContext2D,
  colors: AstronautColors,
  angles: { upper: number; lower: number },
  color: string,
  holdsScanner: boolean,
): void {
  const shoulder = { x: 0.5, y: -14.5 };
  const elbow = {
    x: shoulder.x - Math.sin(angles.upper) * 7.4,
    y: shoulder.y + Math.cos(angles.upper) * 7.4,
  };
  const hand = {
    x: elbow.x - Math.sin(angles.lower) * 7,
    y: elbow.y + Math.cos(angles.lower) * 7,
  };
  limb(context, colors, [shoulder, elbow, hand], 5.6, color);
  if (holdsScanner) {
    context.beginPath();
    context.roundRect(hand.x - 1, hand.y - 6, 5, 9, 1.6);
    shape(context, colors, colors.pack);
    context.fillStyle = colors.lamp;
    context.fillRect(hand.x + 0.6, hand.y - 4.4, 2, 3.4);
  }
  context.beginPath();
  context.arc(hand.x, hand.y, 3.1, 0, Math.PI * 2);
  shape(context, colors, colors.trim);
}

function drawPack(context: CanvasRenderingContext2D, colors: AstronautColors, time: number): void {
  limb(context, colors, [{ x: -12, y: -18 }, { x: -13.5, y: -27 }], 1, colors.pack);
  context.beginPath();
  context.roundRect(-15.5, -19, 10, 17, 4);
  shape(context, colors, colors.pack);
  context.beginPath();
  context.arc(-13.6, -28, 1.9, 0, Math.PI * 2);
  context.globalAlpha = 0.35 + 0.65 * Math.max(0, Math.sin(time * 2.6)) ** 3;
  context.fillStyle = colors.lamp;
  context.fill();
  context.globalAlpha = 1;
}

function drawTorso(context: CanvasRenderingContext2D, colors: AstronautColors): void {
  const fill = context.createLinearGradient(-8, -20, 9, 2);
  fill.addColorStop(0, colors.suit);
  fill.addColorStop(1, colors.suitShade);
  context.beginPath();
  context.roundRect(-8.6, -20, 17.4, 22.5, 7.5);
  shape(context, colors, fill);

  context.fillStyle = colors.trim;
  context.beginPath();
  context.roundRect(1.4, -11.5, 5.6, 4.2, 1.2);
  context.fill();
  if (colors.net) netLines(context, colors.net, [[-8, -8, 8, -16], [-8, -8, 8, -3], [8, -16, 2, 2]]);
}

/** @param tilt below zero looks up. */
function drawHelmet(context: CanvasRenderingContext2D, colors: AstronautColors, tilt: number): void {
  const x = 1.4;
  const y = -30.6;
  context.save();
  context.translate(x, y + 12);
  context.rotate(tilt);
  context.translate(-x, -y - 12);
  const shell = context.createRadialGradient(x - 5, y - 6, 2, x, y, 17);
  shell.addColorStop(0, colors.suit);
  shell.addColorStop(0.6, colors.suit);
  shell.addColorStop(1, colors.suitShade);
  context.beginPath();
  context.arc(x, y, 14.2, 0, Math.PI * 2);
  shape(context, colors, shell);

  const glass = context.createLinearGradient(x, y - 9, x + 10, y + 9);
  glass.addColorStop(0, colors.visor);
  glass.addColorStop(0.55, colors.visor);
  glass.addColorStop(1, colors.visorShine);
  context.beginPath();
  context.ellipse(x + 4.6, y + 0.6, 9.2, 8.4, 0, 0, Math.PI * 2);
  context.lineWidth = 1.2;
  context.strokeStyle = colors.outline;
  context.stroke();
  context.fillStyle = glass;
  context.fill();

  if (colors.net) {
    netLines(context, colors.net, [[x - 14, y, x - 3, y - 7], [x - 14, y, x - 3, y + 8], [x - 5, y - 13, x - 3, y - 7], [x - 6, y + 12, x - 3, y + 8]]);
    context.restore();
    return;
  }
  // A small reflection makes it look like glass.
  context.beginPath();
  context.ellipse(x + 2, y - 3.6, 3.4, 1.7, -0.5, 0, Math.PI * 2);
  context.fillStyle = 'rgba(255, 255, 255, 0.75)';
  context.fill();
  context.restore();
}

function drawScarf(
  context: CanvasRenderingContext2D,
  colors: AstronautColors,
  points: readonly Point[],
): void {
  for (let i = points.length - 1; i > 0; i--) {
    const width = 6 - (i / points.length) * 2.4;
    limb(context, colors, [points[i - 1], points[i]], width, i >= points.length - 2 ? colors.scarfTip : colors.scarf);
  }
  // Drawn again without outlines, so the pieces melt together.
  for (let i = points.length - 1; i > 0; i--) {
    context.beginPath();
    context.moveTo(points[i - 1].x, points[i - 1].y);
    context.lineTo(points[i].x, points[i].y);
    context.lineWidth = 6 - (i / points.length) * 2.4;
    context.strokeStyle = i >= points.length - 2 ? colors.scarfTip : colors.scarf;
    context.stroke();
  }
}

function netLines(
  context: CanvasRenderingContext2D,
  color: string,
  lines: readonly (readonly [number, number, number, number])[],
): void {
  context.beginPath();
  for (const [x0, y0, x1, y1] of lines) {
    context.moveTo(x0, y0);
    context.lineTo(x1, y1);
  }
  context.lineWidth = 0.8;
  context.strokeStyle = color;
  context.stroke();
}
