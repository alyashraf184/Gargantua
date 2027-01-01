import { METAL, polygon } from '../props';
import { LIMA_COLORS } from './keepsakes';

/**
 * Everything that belongs to a cup of tea with Lima: a rug, two cushions, a low table, and a
 * kettle. It looks the same at every camp and in her ship, so that you know the place as soon
 * as you see it. All of it stands on the line y = 0.
 */

type Pen = CanvasRenderingContext2D;

/** Your cushion has the color of your scarf, and hers the color of her collar. */
export const CUSHIONS = { yours: '#2fae9f', hers: LIMA_COLORS.coral } as const;

/** The top of the table, and of a cushion, above the rug. */
export const TABLE = { half: 19, height: 17 };
export const CUSHION = { half: 19, height: 8 };

function piece(pen: Pen, path: Path2D, fill: string | CanvasGradient, width = 2.8): void {
  pen.lineJoin = 'round';
  pen.lineCap = 'round';
  pen.lineWidth = width;
  pen.strokeStyle = METAL.outline;
  pen.stroke(path);
  pen.fillStyle = fill;
  pen.fill(path);
}

/** A woven rug, seen a little from above. */
export function rugShape(half: number): Path2D {
  return polygon([[-half + 9, -3], [half - 9, -3], [half, 7], [-half, 7]]);
}

export function drawRug(pen: Pen, half: number): void {
  const shape = rugShape(half);
  piece(pen, shape, '#a8463c');
  pen.save();
  pen.clip(shape);
  for (const [y, height, color] of [[-1.2, 1.4, LIMA_COLORS.gold], [1.4, 2.6, LIMA_COLORS.cream], [5, 1.2, LIMA_COLORS.gold]] as const) {
    pen.fillStyle = color;
    pen.fillRect(-half, y, half * 2, height);
  }
  // Small diamonds in the middle stripe.
  pen.fillStyle = '#a8463c';
  for (let x = -half + 12; x < half; x += 12) pen.fill(polygon([[x - 4, 2.7], [x, 1.5], [x + 4, 2.7], [x, 3.9]]));
  pen.restore();
  // Fringes at both ends.
  pen.lineWidth = 1.3;
  pen.strokeStyle = LIMA_COLORS.cream;
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 4; i++) {
      const y = -2 + i * 2.2;
      const x = side * (half - 9 + ((y + 3) / 10) * 9);
      pen.beginPath();
      pen.moveTo(x, y);
      pen.lineTo(x + side * 5, y + 1);
      pen.stroke();
    }
  }
}

export function cushionShape(x: number): Path2D {
  const { half, height } = CUSHION;
  const path = new Path2D();
  path.roundRect(x - half, -height + 2, half * 2, height, height / 2);
  return path;
}

/** @param dent how deep somebody has sat in it, from 0 to 1. Hers still remembers her. */
export function drawCushion(pen: Pen, x: number, color: string, dent = 0): void {
  const { half, height } = CUSHION;
  const top = -height + 2;
  const shape = new Path2D(
    `M${x - half + 4} ${top} Q${x} ${top + dent * 5} ${x + half - 4} ${top} Q${x + half + 1} ${top + 1} ${x + half} ${top + height / 2} ` +
      `Q${x + half} 2 ${x + half - 4} 2 L${x - half + 4} 2 Q${x - half} 2 ${x - half} ${top + height / 2} Q${x - half - 1} ${top + 1} ${x - half + 4} ${top}Z`,
  );
  piece(pen, shape, color);
  pen.save();
  pen.clip(shape);
  pen.fillStyle = 'rgba(30, 12, 34, 0.24)';
  pen.fillRect(x - half, top + height * 0.58, half * 2, height);
  pen.restore();
  pen.fillStyle = LIMA_COLORS.gold;
  for (const side of [-1, 1]) {
    pen.beginPath();
    pen.arc(x + side * (half + 0.5), top + 1.5, 1.7, 0, Math.PI * 2);
    pen.fill();
  }
}

export function tableShape(): Path2D {
  const { half, height } = TABLE;
  const path = new Path2D();
  path.roundRect(-half, -height, half * 2, 5, 2);
  path.rect(-half + 4, -height + 5, 4, height - 4);
  path.rect(half - 8, -height + 5, 4, height - 4);
  return path;
}

/** It was the box of a machine once. */
export function drawTable(pen: Pen): void {
  const { half, height } = TABLE;
  for (const x of [-half + 4, half - 8]) {
    const leg = new Path2D();
    leg.rect(x, -height + 4, 4, height - 3);
    piece(pen, leg, LIMA_COLORS.woodDark);
  }
  const shelf = new Path2D();
  shelf.rect(-half + 6, -7, half * 2 - 12, 2.4);
  piece(pen, shelf, LIMA_COLORS.woodDark, 2);
  const top = new Path2D();
  top.roundRect(-half, -height, half * 2, 5, 2);
  piece(pen, top, LIMA_COLORS.wood);
  pen.strokeStyle = 'rgba(70, 34, 30, 0.45)';
  pen.lineWidth = 1;
  pen.beginPath();
  pen.moveTo(-half + 4, -height + 2.6);
  pen.lineTo(half - 10, -height + 2.2);
  pen.stroke();
}

/** A round kettle with a dent. x is its middle, and y is what it stands on. */
export function drawKettle(pen: Pen, x: number, y: number): void {
  pen.save();
  pen.translate(x, y);
  const handle = new Path2D('M-6 -11 Q-7 -20 0 -20 T6 -11');
  pen.lineCap = 'round';
  for (const [width, color] of [[4, METAL.outline], [1.9, LIMA_COLORS.woodDark]] as const) {
    pen.lineWidth = width;
    pen.strokeStyle = color;
    pen.stroke(handle);
  }
  piece(pen, polygon([[6, -7], [13, -12], [14.4, -10], [7, -2]]), '#c9785a', 2.4);
  const body = new Path2D('M-8 0 Q-11 -6 -7 -11 L7 -11 Q11 -6 8 0Z');
  piece(pen, body, '#d98a62', 2.4);
  pen.fillStyle = 'rgba(255, 236, 200, 0.75)';
  pen.beginPath();
  pen.ellipse(-4.4, -7, 1.5, 2.8, 0.2, 0, Math.PI * 2);
  pen.fill();
  const lid = new Path2D();
  lid.roundRect(-6, -13, 12, 3, 1.4);
  piece(pen, lid, '#c9785a', 2);
  pen.fillStyle = METAL.outline;
  pen.beginPath();
  pen.arc(0, -14.4, 1.7, 0, Math.PI * 2);
  pen.fill();
  pen.restore();
}

/** Where the steam comes out of a kettle that stands at 0, 0. */
export const SPOUT = { x: 14, y: -13 };

/** A cup with a straw, because both of you wear a helmet. x is its middle, and y its foot. */
export function drawCup(pen: Pen, x: number, y: number, color: string, hasStraw = true): void {
  pen.save();
  pen.translate(x, y);
  if (hasStraw) {
    const straw = new Path2D('M1 -5 L3 -11 L6.4 -12.6');
    for (const [width, tone] of [[2.8, METAL.outline], [1.4, LIMA_COLORS.cream]] as const) {
      pen.lineWidth = width;
      pen.lineCap = 'round';
      pen.lineJoin = 'round';
      pen.strokeStyle = tone;
      pen.stroke(straw);
    }
  }
  const ear = new Path2D();
  ear.arc(-4, -3.4, 2, 0, Math.PI * 2);
  pen.lineWidth = 2.8;
  pen.strokeStyle = METAL.outline;
  pen.stroke(ear);
  pen.lineWidth = 1.2;
  pen.strokeStyle = color;
  pen.stroke(ear);
  piece(pen, new Path2D('M-4 -6.6 L4 -6.6 L3 0 L-3 0Z'), color, 2);
  pen.restore();
}
