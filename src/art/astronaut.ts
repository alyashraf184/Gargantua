import { FIRST_SCARF, type Scarf } from '../data/scarves';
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
  /** 0 on land, 1 while swimming. Then `step` is where in the stroke we are. */
  swim: number;
  /** How far the whole body leans forward, in radians. Half of pi is lying on the belly. */
  tilt: number;
  /** 0 has none, a bit is folded on the back, and at 1 they are wide open. */
  wings: number;
  /** 0 to 1: both arms are up in the air. This and the next two are 0 if left out. */
  cheer?: number;
  /** 1 right after a hit, when the head snaps back. It fades quickly. */
  flinch?: number;
  /** 0 to 1: no strength left. Down on the knees, with a hanging head. */
  faint?: number;
  /** 0 to 1: one hand holds a cup of tea in front of the helmet. */
  cup?: number;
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
  /** The cup of tea. Without a color, it is as teal as the first scarf. */
  cup?: string;
  /** A wide sun hat on top of the helmet. */
  hat?: string;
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
  scarf: FIRST_SCARF.color,
  scarfTip: FIRST_SCARF.tip,
  lamp: '#8ff5e2',
};

/** The same suit with another scarf. */
export const suitWith = ({ color, tip }: Scarf): AstronautColors => ({ ...PAINTED_SUIT, scarf: color, scarfTip: tip });

/** The explorer is invented too, so Reality View shows only lines. */
export const WIRE_SUIT: AstronautColors = {
  // A bit brighter than everything else, because this is the one thing you always have to find.
  outline: '#f1ecff',
  outlineWidth: 1.7,
  suit: '#1d1a38',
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
/** And when kneeling. */
const KNEELING_HEIGHT = 11.5;
/** A swimmer turns around this height. */
const MIDDLE = 24;

/** Where a spot of the upright body is after the whole body has leaned forward. */
export function tilted({ x, y }: Point, tilt: number): Point {
  const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)];
  return { x: x * cos - (y + MIDDLE) * sin, y: x * sin + (y + MIDDLE) * cos - MIDDLE };
}

export function drawAstronaut(context: CanvasRenderingContext2D, pose: Pose, colors: AstronautColors): void {
  const { cheer = 0, flinch = 0, faint = 0, cup = 0 } = pose;
  const longer = 1 + HAPPY_ARMS * cheer;
  const lightness = 1 - pose.weight;
  const bounce = -Math.cos(pose.step * 4 * Math.PI) * (0.7 + lightness * 1.3) * pose.pace;
  const breath = Math.sin(pose.time * 1.8) * 0.45 * (1 - pose.pace);
  const grounded = 1 - pose.air;
  const upright = -HIP_HEIGHT + pose.squash * 7 + pose.weight * 1.4 + (bounce + breath) * grounded;
  const seated = upright + (-SITTING_HEIGHT - upright) * pose.rest;
  const hip = seated + (-KNEELING_HEIGHT - seated) * faint * (1 - pose.swim);
  const lean =
    pose.pace * (0.08 + pose.weight * 0.13) * grounded +
    pose.squash * 0.14 +
    pose.air * 0.06 -
    flinch * 0.42 +
    faint * 0.62 -
    pose.rest * (0.2 + Math.sin(pose.time * 1.1) * 0.012);

  context.lineCap = 'round';
  context.lineJoin = 'round';

  const frontFoot = footPlace(pose, 0);
  const backFoot = footPlace(pose, 0.5);
  const swing = Math.sin(pose.step * 2 * Math.PI) * 0.75 * pose.pace * grounded;

  leaning(context, pose.tilt, () => {
    drawLeg(context, colors, hip, backFoot, colors.suitShade);
    inBody(context, hip, lean, () => {
      drawArm(context, colors, cheering(armAngles(pose, swing), BACK_ARM_UP, cheer), colors.suitShade, false, longer);
      if (pose.wings > 0) drawWing(context, colors, pose, true);
      drawPack(context, colors, pose.time);
    });
  });
  drawScarf(context, colors, pose.scarf);
  leaning(context, pose.tilt, () => {
    drawLeg(context, colors, hip, frontFoot, colors.suit);
    inBody(context, hip, lean, () => {
      drawTorso(context, colors);
      if (pose.wings > 0) drawWing(context, colors, pose, false);
      // Whoever swims looks where they are going.
      const looksUp = pose.rest * 0.16 + Math.min(0.5, pose.tilt * 0.35) + flinch * 0.3 + cheer * 0.16;
      drawHelmet(context, colors, faint * 0.42 - looksUp);
      const angles = armAngles(pose, -swing);
      const raised = { upper: -1.25, lower: -1.7 };
      // Now and then, whoever drinks tea lifts the cup a little.
      const sip = Math.max(0, Math.sin(pose.time * 0.9)) ** 6 * 0.16;
      const upper = mix(mix(angles.upper, raised.upper, pose.scan), HOLDS_CUP.upper - sip, cup);
      const lower = mix(mix(angles.lower, raised.lower, pose.scan), HOLDS_CUP.lower - sip, cup);
      if (cup > 0.5) drawTea(context, colors, handOf({ upper, lower }, longer));
      drawArm(context, colors, cheering({ upper, lower }, FRONT_ARM_UP, cheer), colors.suit, pose.scan > 0.3, longer);
    });
  });
}

/** Everything in here leans forward with the body. */
function leaning(context: CanvasRenderingContext2D, tilt: number, draw: () => void): void {
  context.save();
  context.translate(0, -MIDDLE);
  context.rotate(tilt);
  context.translate(0, MIDDLE);
  draw();
  context.restore();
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
  const sitting = blend(upright, { x: isFront ? 12.5 : 16.5, y: 0 }, pose.rest);
  const standing = blend(sitting, { x: isFront ? -9 : -13, y: 0 }, pose.faint ?? 0);
  const rising = isFront ? { x: 1, y: -1 } : { x: -7, y: 1 };
  const falling = isFront ? { x: 6, y: -5 } : { x: -5, y: -2 };
  const flying = blend(rising, falling, (pose.fall + 1) / 2);
  const dry = blend(blend(standing, walking, Math.min(1, pose.pace * 3)), flying, pose.air);
  // Legs kick up and down, one after the other.
  const kick = Math.sin((pose.step + offset) * 4 * Math.PI) * (0.35 + 0.65 * pose.pace);
  return blend(dry, { x: kick * 7 - 1.5, y: 1 - Math.max(0, kick) * 3 }, pose.swim);
}

interface ArmAngles {
  upper: number;
  lower: number;
}
/** The hand is in front of the chest, so that the straw reaches the helmet. */
const HOLDS_CUP: ArmAngles = { upper: -0.42, lower: -1.92 };

const mix = (from: number, to: number, share: number): number => from + (to - from) * share;


/** Up on both sides of the helmet, so that it does not hide them. */
const FRONT_ARM_UP: ArmAngles = { upper: -1.75, lower: -2.65 };
const BACK_ARM_UP: ArmAngles = { upper: 1.75, lower: 2.65 };
/** The arms are short and the helmet is big. Happy arms may be this much longer. */
const HAPPY_ARMS = 0.6;

function cheering(arm: ArmAngles, up: ArmAngles, amount: number): ArmAngles {
  return { upper: arm.upper + (up.upper - arm.upper) * amount, lower: arm.lower + (up.lower - arm.lower) * amount };
}

function armAngles(pose: Pose, swing: number): ArmAngles {
  const { flinch = 0, faint = 0 } = pose;
  // Angles from hanging straight down. Positive swings backward.
  const floating = 0.5 + pose.fall * 0.6;
  const upper = swing + 0.12 + pose.air * floating * Math.sign(swing || 1);
  const lower = swing - 0.35 - pose.pace * 0.35 - pose.air * 0.3;
  // Both arms reach forward together, and then push the water back.
  const reach = (1 + Math.cos(pose.step * 2 * Math.PI)) / 2;
  const wide = 0.3 + 0.7 * pose.pace;
  const stroke = { upper: -0.5 - 2.3 * reach * wide, lower: -1.1 - 1.8 * reach * wide };
  // Sitting, the hands lie on the ground behind the back.
  const settle = (dry: number, sitting: number, swimming: number): number => {
    const onLand = dry + (sitting - dry) * pose.rest;
    return onLand + (swimming - onLand) * pose.swim;
  };
  // After a hit both arms fly forward, and without strength they just hang down.
  const limp = (angle: number, hanging: number): number => angle + (hanging - angle) * faint - flinch * 0.9;
  return {
    upper: limp(settle(upper, 0.85, stroke.upper), -0.75),
    lower: limp(settle(lower, 0.5, stroke.lower), -0.6),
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

const SHOULDER: Point = { x: 0.5, y: -14.5 };
const elbowOf = ({ upper }: ArmAngles, longer: number): Point => ({
  x: SHOULDER.x - Math.sin(upper) * 7.4 * longer,
  y: SHOULDER.y + Math.cos(upper) * 7.4 * longer,
});
const handOf = (angles: ArmAngles, longer: number): Point => {
  const elbow = elbowOf(angles, longer);
  return { x: elbow.x - Math.sin(angles.lower) * 7 * longer, y: elbow.y + Math.cos(angles.lower) * 7 * longer };
};

/** A cup in the hand, and a straw with a knee that goes up to the visor. */
function drawTea(context: CanvasRenderingContext2D, colors: AstronautColors, hand: Point): void {
  const x = hand.x + 3.4;
  const y = hand.y + 1.5;
  limb(context, colors, [{ x, y: y - 4 }, { x: x - 1.2, y: y - 9 }, { x: x - 4.4, y: y - 10.6 }], 1.2, colors.suit);
  context.beginPath();
  context.moveTo(x - 4, y - 5);
  context.lineTo(x + 4, y - 5);
  context.lineTo(x + 3, y + 2.4);
  context.lineTo(x - 3, y + 2.4);
  context.closePath();
  shape(context, colors, colors.cup ?? '#2fae9f');
}

function drawArm(
  context: CanvasRenderingContext2D,
  colors: AstronautColors,
  angles: ArmAngles,
  color: string,
  holdsScanner: boolean,
  longer: number,
): void {
  const elbow = elbowOf(angles, longer);
  const hand = handOf(angles, longer);
  limb(context, colors, [SHOULDER, elbow, hand], 5.6, color);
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

/** A small wing of cloth on the backpack. Both of them beat together with the legs. */
function drawWing(context: CanvasRenderingContext2D, colors: AstronautColors, pose: Pose, isFar: boolean): void {
  const { wings, step, pace } = pose;
  const beat = Math.sin(step * 2 * Math.PI) * (0.16 + 0.34 * pace);
  // Folded, they hang down along the back.
  const angle = -1.15 + (1.4 + (isFar ? 0.42 : 0) + beat * (isFar ? 1 : -1)) * wings;
  const size = 0.62 + 0.38 * wings;
  context.save();
  context.translate(-11, -13);
  context.rotate(angle);
  context.scale(size, size);
  context.beginPath();
  context.moveTo(2, -3);
  context.bezierCurveTo(-8, -15, -24, -19, -38, -13);
  context.quadraticCurveTo(-31, -9, -29, -3);
  context.quadraticCurveTo(-21, -6, -18, 3);
  context.quadraticCurveTo(-10, -1, 0, 5);
  context.closePath();
  shape(context, colors, isFar ? colors.scarf : colors.scarfTip);
  context.beginPath();
  for (const [x, y] of [[-38, -13], [-29, -3], [-18, 3]] as const) {
    context.moveTo(0, 0);
    context.lineTo(x, y);
  }
  context.lineWidth = 1.2;
  context.strokeStyle = colors.net ?? colors.outline;
  context.stroke();
  context.restore();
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
  if (colors.hat) drawHat(context, colors, colors.hat, x, y);
  // A small reflection makes it look like glass.
  context.beginPath();
  context.ellipse(x + 2, y - 3.6, 3.4, 1.7, -0.5, 0, Math.PI * 2);
  context.fillStyle = 'rgba(255, 255, 255, 0.75)';
  context.fill();
  context.restore();
}

/** A sun hat on top of a helmet. It makes no sense, and it looks wonderful. */
function drawHat(context: CanvasRenderingContext2D, colors: AstronautColors, color: string, x: number, y: number): void {
  context.save();
  context.translate(x - 1, y - 10.5);
  context.rotate(-0.1);
  context.beginPath();
  context.ellipse(0, 0, 18.5, 4, 0, 0, Math.PI * 2);
  shape(context, colors, color);
  context.beginPath();
  context.moveTo(-9.6, -0.8);
  context.bezierCurveTo(-10.5, -14, 10.5, -14, 9.6, -0.8);
  context.quadraticCurveTo(0, 2.4, -9.6, -0.8);
  context.closePath();
  shape(context, colors, color);
  context.beginPath();
  context.moveTo(-9.8, -2.6);
  context.quadraticCurveTo(0, 0.8, 9.8, -2.6);
  context.lineWidth = 2.8;
  context.strokeStyle = '#d9694f';
  context.stroke();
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
