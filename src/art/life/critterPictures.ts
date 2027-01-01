/**
 * Paints the small animals. Each picture is only a few pixels wide, so there are few
 * lines: a dark edge, two or three colors, and eyes. Everybody looks to the right.
 */

export interface CritterColors {
  edge: string;
  body: string;
  /** The side that catches the light. */
  light: string;
  /** Wings, stripes and ears. */
  accent: string;
  /** Beaks, noses and the tips of things. */
  tip: string;
}

type Pen = CanvasRenderingContext2D;

/** A picture and the spot inside of it that counts as its place. From 0 to 1. */
export interface Sprite {
  width: number;
  height: number;
  origin: readonly [number, number];
  paint(pen: Pen): void;
}

const EYE = '#fff8ec';
const PUPIL = '#1a1022';

function shape(pen: Pen, fill: string | CanvasGradient, edge: string, width = 1.7): void {
  pen.lineJoin = 'round';
  pen.lineCap = 'round';
  pen.strokeStyle = edge;
  pen.lineWidth = width;
  pen.stroke();
  pen.fillStyle = fill;
  pen.fill();
}

function oval(pen: Pen, x: number, y: number, rx: number, ry: number, turn = 0): void {
  pen.beginPath();
  pen.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
}

function dot(pen: Pen, x: number, y: number, radius: number, color: string): void {
  oval(pen, x, y, radius, radius);
  pen.fillStyle = color;
  pen.fill();
}

function shaded(pen: Pen, { light, body }: CritterColors, x: number, y: number, radius: number): CanvasGradient {
  const fill = pen.createRadialGradient(x - radius * 0.35, y - radius * 0.45, radius * 0.1, x, y, radius * 1.15);
  fill.addColorStop(0, light);
  fill.addColorStop(1, body);
  return fill;
}

/* ---- Birds ---- */

export type BirdPose = 'sits' | 'up' | 'middle' | 'down';

export function bird(colors: CritterColors, pose: BirdPose): Sprite {
  const { edge, light, accent, tip } = colors;
  return {
    width: 52,
    height: 50,
    origin: [0.5, 0.8],
    paint(pen) {
      pen.translate(26, 40);
      const isFlying = pose !== 'sits';
      if (isFlying) pen.translate(0, 4);
      // The tail.
      pen.beginPath();
      pen.moveTo(-6, -10);
      pen.lineTo(-19, isFlying ? -11 : -6);
      pen.lineTo(-17, isFlying ? -6.5 : -2.4);
      pen.lineTo(-5, -5.5);
      pen.closePath();
      shape(pen, accent, edge);
      const wing = (far: boolean): void => {
        const reach = { up: -21, middle: -9, down: 12, sits: 0 }[pose];
        const lean = far ? 5 : 0;
        pen.beginPath();
        pen.moveTo(4 + lean, -11.5);
        pen.quadraticCurveTo(-1 + lean, -12 + reach * 0.75, -13 + lean, -10 + reach);
        pen.quadraticCurveTo(-10 + lean, -7 + reach * 0.3, -6 + lean, -7.5);
        pen.closePath();
        shape(pen, far ? edge : accent, edge);
      };
      if (isFlying) wing(true);
      else {
        pen.strokeStyle = tip;
        pen.lineWidth = 1.5;
        pen.beginPath();
        for (const x of [-1.5, 3]) {
          pen.moveTo(x, -3);
          pen.lineTo(x + 0.4, 0);
        }
        pen.stroke();
      }
      oval(pen, 0, -8.6, 10, 6.6, isFlying ? 0.02 : -0.22);
      shape(pen, shaded(pen, colors, 1, -8, 10), edge);
      oval(pen, 8.6, isFlying ? -13 : -16, 5.4, 5.2);
      shape(pen, shaded(pen, colors, 8.6, -15, 6), edge);
      pen.beginPath();
      const beak = isFlying ? -12.6 : -15.6;
      pen.moveTo(13.4, beak - 1.6);
      pen.lineTo(18.4, beak + 0.6);
      pen.lineTo(13, beak + 2);
      pen.closePath();
      shape(pen, tip, edge, 1.2);
      dot(pen, 10.2, beak - 1.4, 1.9, EYE);
      dot(pen, 10.7, beak - 1.3, 1.1, PUPIL);
      if (isFlying) wing(false);
      else {
        oval(pen, -2.6, -9.4, 7, 3.9, 0.12);
        shape(pen, accent, edge, 1.3);
      }
      // A little light on its chest.
      pen.globalAlpha = 0.5;
      dot(pen, 4.6, -8, 2.2, light);
    },
  };
}

/* ---- Fish ---- */

/** @param swing where the tail is, from -1 to 1 */
export function fish({ edge, body, light, accent, tip }: CritterColors, swing: number): Sprite {
  return {
    width: 34,
    height: 22,
    origin: [0.5, 0.5],
    paint(pen) {
      pen.translate(17, 11);
      pen.beginPath();
      pen.moveTo(-7, 0);
      pen.lineTo(-14, -5 + swing * 2.5);
      pen.lineTo(-12, swing * 3);
      pen.lineTo(-14, 5 + swing * 2.5);
      pen.closePath();
      shape(pen, accent, edge, 1.4);
      pen.beginPath();
      pen.moveTo(12, 0);
      pen.quadraticCurveTo(4, -7.6, -8, -1);
      pen.quadraticCurveTo(-9, 0, -8, 1);
      pen.quadraticCurveTo(4, 7.6, 12, 0);
      const fill = pen.createLinearGradient(0, -5, 0, 6);
      fill.addColorStop(0, body);
      fill.addColorStop(1, light);
      shape(pen, fill, edge, 1.4);
      pen.strokeStyle = tip;
      pen.lineWidth = 1.3;
      pen.beginPath();
      pen.moveTo(-6, 0);
      pen.lineTo(4, -0.4);
      pen.stroke();
      dot(pen, 7, -1.2, 1.9, EYE);
      dot(pen, 7.5, -1.1, 1.1, PUPIL);
    },
  };
}

/* ---- Those who look out of a hole. Their eyes are a second picture, so they can follow you. ---- */

export type PeekerKind = 'crest' | 'flame' | 'mouse' | 'eel';

/** Where the middle between both eyes is, below the top of the picture, and how far they are apart. */
export const PEEKER_EYES: Readonly<Record<PeekerKind, { y: number; apart: number; radius: number }>> = {
  crest: { y: 17, apart: 9.4, radius: 4.1 },
  flame: { y: 22, apart: 8.4, radius: 3.6 },
  mouse: { y: 19, apart: 9, radius: 3.4 },
  eel: { y: 9.5, apart: 6.4, radius: 2.9 },
};

export function peeker(colors: CritterColors, kind: PeekerKind): Sprite {
  const { edge, body, light, accent, tip } = colors;
  const { y, apart, radius } = PEEKER_EYES[kind];
  return {
    width: 36,
    height: 50,
    origin: [0.5, 1],
    paint(pen) {
      pen.translate(18, 0);
      switch (kind) {
        case 'crest':
          for (const [x, high] of [[-6, 7], [0, 1.6], [6, 7]] as const) {
            pen.beginPath();
            pen.moveTo(x - 3, 12);
            pen.quadraticCurveTo(x - 1, high + 3, x + x * 0.35, high);
            pen.quadraticCurveTo(x + 2, high + 4, x + 3, 12);
            shape(pen, tip, edge, 1.4);
          }
          column(pen, 10.4, 9, 11.5);
          shape(pen, shaded(pen, colors, 0, 18, 16), edge);
          break;
        case 'flame': {
          pen.beginPath();
          pen.moveTo(-10, 50);
          pen.bezierCurveTo(-13, 34, -13, 20, -4, 13);
          pen.bezierCurveTo(-3, 9, -5, 6, 1, 1.4);
          pen.bezierCurveTo(1, 8, 8, 9, 10, 19);
          pen.bezierCurveTo(13, 30, 11, 40, 10, 50);
          const fire = pen.createLinearGradient(0, 2, 0, 50);
          fire.addColorStop(0, tip);
          fire.addColorStop(0.35, light);
          fire.addColorStop(1, body);
          shape(pen, fire, edge);
          break;
        }
        case 'mouse':
          for (const side of [-1, 1]) {
            oval(pen, side * 9, 8.5, 6.6, 7);
            shape(pen, body, edge);
            oval(pen, side * 9, 9, 3.6, 4);
            pen.fillStyle = accent;
            pen.fill();
          }
          column(pen, 11, 10.5, 11.5);
          shape(pen, shaded(pen, colors, 0, 20, 17), edge);
          dot(pen, 0, 24.6, 2.1, tip);
          pen.strokeStyle = edge;
          pen.lineWidth = 0.9;
          pen.beginPath();
          for (const side of [-1, 1]) {
            pen.moveTo(side * 4, 25.4);
            pen.lineTo(side * 12, 24);
            pen.moveTo(side * 4, 27);
            pen.lineTo(side * 11.4, 28.2);
          }
          pen.stroke();
          break;
        case 'eel':
          column(pen, 6.2, 2, 7);
          shape(pen, shaded(pen, colors, 0, 9, 10), edge, 1.5);
          pen.save();
          pen.clip();
          pen.strokeStyle = accent;
          pen.lineWidth = 3;
          for (let at = 21; at < 50; at += 8) {
            pen.beginPath();
            pen.moveTo(-8, at);
            pen.quadraticCurveTo(0, at + 4, 8, at);
            pen.stroke();
          }
          pen.restore();
          break;
      }
      for (const side of [-1, 1]) dot(pen, (side * apart) / 2, y, radius, EYE);
    },
  };
}

/** A body like a finger, round at the top. */
function column(pen: Pen, half: number, top: number, round: number): void {
  pen.beginPath();
  pen.moveTo(-half, 50);
  pen.lineTo(-half, top + round);
  pen.quadraticCurveTo(-half, top, 0, top);
  pen.quadraticCurveTo(half, top, half, top + round);
  pen.lineTo(half, 50);
}

/** Both pupils. They move inside of the white parts. */
export function pupils(kind: PeekerKind): Sprite {
  const { apart, radius } = PEEKER_EYES[kind];
  return {
    width: 20,
    height: 8,
    origin: [0.5, 0.5],
    paint(pen) {
      pen.translate(10, 4);
      for (const side of [-1, 1]) {
        dot(pen, (side * apart) / 2, 0, radius * 0.58, PUPIL);
        dot(pen, (side * apart) / 2 - 0.7, -0.8, radius * 0.2, EYE);
      }
    },
  };
}

/* ---- A snowball with a face, or without one ---- */

export function puff(colors: CritterColors, isHiding: boolean): Sprite {
  const { edge, light, accent, tip } = colors;
  return {
    width: 46,
    height: 42,
    origin: [0.5, 0.95],
    paint(pen) {
      pen.translate(23, 40);
      if (!isHiding) {
        for (const x of [-5.5, 5.5]) {
          oval(pen, x + 1, -1.2, 3.6, 2.2);
          shape(pen, tip, edge, 1.3);
        }
      }
      pen.beginPath();
      const tufts = 15;
      for (let i = 0; i <= tufts; i++) {
        const angle = (i / tufts) * Math.PI * 2;
        const radius = 15 + (i % 2) * 1.9;
        const [x, y] = [Math.cos(angle) * radius, -16 + Math.sin(angle) * radius * 0.94];
        if (i === 0) pen.moveTo(x, y);
        else pen.quadraticCurveTo(Math.cos(angle - 0.2) * 18, -16 + Math.sin(angle - 0.2) * 17, x, y);
      }
      shape(pen, shaded(pen, colors, 0, -17, 18), edge);
      if (isHiding) {
        pen.strokeStyle = accent;
        pen.lineWidth = 1.2;
        pen.beginPath();
        pen.arc(-1, -15, 9, 0.5, 1.5);
        pen.stroke();
        return;
      }
      for (const x of [1, 9]) {
        dot(pen, x, -18, 2.7, PUPIL);
        dot(pen, x + 0.8, -19, 0.95, light);
      }
      pen.globalAlpha = 0.7;
      for (const x of [-2.4, 11.6]) dot(pen, x, -13.6, 2, accent);
    },
  };
}

/* ---- A pebble, with or without legs ---- */

export type PebblePose = 'pebble' | 'left' | 'right';

export function pebble(colors: CritterColors, pose: PebblePose): Sprite {
  const { edge, light, accent, tip } = colors;
  const lift = pose === 'pebble' ? 0 : 7;
  return {
    width: 48,
    height: 40,
    origin: [0.5, 0.95],
    paint(pen) {
      pen.translate(24, 38);
      if (lift > 0) {
        pen.strokeStyle = edge;
        pen.lineWidth = 2.6;
        pen.lineCap = 'round';
        const step = pose === 'left' ? 1 : -1;
        pen.beginPath();
        [-9, -3, 4, 10].forEach((x, i) => {
          const side = i % 2 === 0 ? step : -step;
          pen.moveTo(x, -lift - 2);
          pen.lineTo(x + side * 4 + (x > 0 ? 2 : -2), -3.6);
          pen.lineTo(x + side * 5, 0);
        });
        pen.stroke();
        for (const x of [9, 14]) {
          pen.lineWidth = 1.8;
          pen.beginPath();
          pen.moveTo(x - 2, -lift - 11);
          pen.lineTo(x, -lift - 19);
          pen.stroke();
          dot(pen, x, -lift - 20, 3, EYE);
          dot(pen, x + 0.9, -lift - 20, 1.5, PUPIL);
        }
      }
      oval(pen, 0, -lift - 7.6, 15, 8.8, -0.04);
      shape(pen, shaded(pen, colors, 0, -lift - 8, 15), edge);
      pen.save();
      pen.clip();
      pen.lineWidth = 2.2;
      [accent, light, tip].forEach((color, i) => {
        pen.strokeStyle = color;
        pen.beginPath();
        pen.ellipse(-3, -lift - 5 + i * 3.4, 17 - i * 2, 7, -0.1, Math.PI, Math.PI * 2);
        pen.stroke();
      });
      pen.restore();
    },
  };
}
