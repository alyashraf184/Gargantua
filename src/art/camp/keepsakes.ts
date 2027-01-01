import type { KeepsakeId } from '../../data/camps';
import { METAL, polygon } from '../props';

/**
 * The nine things that Lima forgot. Each of them stands on the point 0, 0 and is at most
 * as large as KEEPSAKE_SIZE. The same drawings are used at the camps, in the logbook, and
 * on the shelf of her ship.
 */

export const KEEPSAKE_SIZE = { width: 40, height: 34 };

/** Colors that belong to Lima: her collar, her cushion, her rug, and her lamp. */
export const LIMA_COLORS = {
  coral: '#d9694f',
  coralDark: '#a8463c',
  cream: '#efe3cf',
  gold: '#ffc766',
  wood: '#b98464',
  woodDark: '#8a5a48',
} as const;

type Pen = CanvasRenderingContext2D;

/** Small things get a thinner outline than machines. */
function piece(pen: Pen, path: Path2D, fill: string): void {
  pen.lineJoin = 'round';
  pen.lineCap = 'round';
  pen.lineWidth = 2.4;
  pen.strokeStyle = METAL.outline;
  pen.stroke(path);
  pen.fillStyle = fill;
  pen.fill(path);
}

function line(pen: Pen, path: Path2D, width: number, color: string): void {
  pen.lineCap = 'round';
  pen.lineWidth = width;
  pen.strokeStyle = color;
  pen.stroke(path);
}

const circle = (x: number, y: number, radius: number): Path2D => {
  const path = new Path2D();
  path.arc(x, y, radius, 0, Math.PI * 2);
  return path;
};

const box = (x: number, y: number, width: number, height: number, round: number): Path2D => {
  const path = new Path2D();
  path.roundRect(x, y, width, height, round);
  return path;
};

const DRAW: Readonly<Record<KeepsakeId, (pen: Pen) => void>> = {
  sunglasses(pen) {
    line(pen, new Path2D('M-14 -10 Q-19 -9 -18 -2 M14 -10 Q19 -9 18 -2'), 3.6, METAL.outline);
    line(pen, new Path2D('M-14 -10 Q-19 -9 -18 -2 M14 -10 Q19 -9 18 -2'), 1.6, LIMA_COLORS.coral);
    line(pen, new Path2D('M-4 -9 Q0 -12 4 -9'), 4, METAL.outline);
    line(pen, new Path2D('M-4 -9 Q0 -12 4 -9'), 2, LIMA_COLORS.coral);
    for (const x of [-9, 9]) {
      piece(pen, circle(x, -7.5, 7), LIMA_COLORS.coral);
      pen.fillStyle = '#2a1a34';
      pen.fill(circle(x, -7.5, 5));
      line(pen, new Path2D(`M${x - 3} -9 Q${x - 1.5} -11.4 ${x + 1} -11`), 1.4, '#ffd9a8');
    }
  },
  'lunch-box'(pen) {
    // Somebody very heavy sat on it.
    piece(pen, polygon([[-17, 0], [-19, -6], [-8, -7.5], [3, -5.5], [18, -8], [18, -1], [6, 0]]), '#4f9fb8');
    line(pen, new Path2D('M-18 -4 Q-6 -5.5 3 -3.4 T18 -5'), 1.6, '#bfeaf0');
    line(pen, new Path2D('M-7 -8 Q-3 -11.5 2 -9 T6 -7'), 3.8, METAL.outline);
    line(pen, new Path2D('M-7 -8 Q-3 -11.5 2 -9 T6 -7'), 1.7, LIMA_COLORS.gold);
    // A bit of the sandwich.
    piece(pen, polygon([[11, -8], [19, -11], [21, -7.4]]), '#f0cf94');
  },
  sock(pen) {
    const shape = new Path2D('M-6 -30 L6 -30 L6 -13 Q7 -9 13 -8 Q18 -6 16 -2 Q14 0 9 0 L-1 0 Q-6 -1 -6 -8 Z');
    piece(pen, shape, LIMA_COLORS.cream);
    pen.save();
    pen.clip(shape);
    pen.fillStyle = LIMA_COLORS.coral;
    for (const y of [-25, -18, -11]) pen.fillRect(-8, y, 18, 3.4);
    pen.fillStyle = '#4f9fb8';
    pen.fill(circle(15, -2, 5));
    pen.restore();
    piece(pen, box(-7, -32, 14, 4.4, 2), LIMA_COLORS.coral);
  },
  hat(pen) {
    // A sun hat with a wide brim, and a ribbon that the wind liked very much.
    piece(pen, new Path2D('M-20 -4 Q-10 -10 0 -10 T20 -4 Q10 1 0 1 T-20 -4Z'), '#e8c983');
    piece(pen, new Path2D('M-10 -6 Q-11 -20 0 -20 T10 -6 Q0 -2.6 -10 -6Z'), '#f2dba0');
    line(pen, new Path2D('M-10.2 -8.6 Q0 -5 10.2 -8.6'), 3.6, LIMA_COLORS.coral);
    piece(pen, polygon([[9, -9], [18, -13], [16, -8], [20, -4.6]]), LIMA_COLORS.coral);
  },
  drawing(pen) {
    pen.save();
    pen.rotate(-0.07);
    piece(pen, box(-16, -26, 32, 26, 1.5), '#f7efdf');
    // A giant with a hat. One arm is up.
    line(pen, new Path2D('M-7 -3 L-5 -12 M6 -3 L4 -12'), 2, '#7c4a3c');
    line(pen, new Path2D('M5 -13 Q10 -14 11 -20'), 2, '#7c4a3c');
    line(pen, new Path2D('M-13 -13.5 Q-1 -24 10 -13.5 Z'), 2.2, LIMA_COLORS.coral);
    pen.fillStyle = '#7c4a3c';
    for (const x of [-3, 2]) pen.fill(circle(x, -10.6, 1));
    line(pen, new Path2D('M-3 -8 Q-0.5 -6 2 -8'), 1.2, '#7c4a3c');
    pen.restore();
  },
  mitt(pen) {
    const shape = new Path2D('M-8 0 L-9 -13 Q-9 -28 0 -28 Q5 -28 7 -24 L5 -21 L9 -19 L7 -16 L10 -14 L9 0Z');
    const thumb = new Path2D('M-8 -8 Q-17 -10 -16 -17 Q-13 -21 -9 -15 Z');
    piece(pen, thumb, '#c8553f');
    piece(pen, shape, LIMA_COLORS.coral);
    for (const [x, y] of [[-4, -21], [1, -15], [-4, -9]] as const) {
      pen.fillStyle = LIMA_COLORS.cream;
      pen.fill(circle(x, y, 1.7));
    }
    // What the worm has left is a bit burned at the edge.
    line(pen, new Path2D('M7 -24 L5 -21 L9 -19 L7 -16 L10 -14'), 2, '#3a1a1c');
    piece(pen, box(-10, -5, 20, 5, 2), LIMA_COLORS.cream);
  },
  'little-bell'(pen) {
    line(pen, new Path2D('M0 -24 Q-6 -30 0 -32 T0 -24'), 3.8, METAL.outline);
    line(pen, new Path2D('M0 -24 Q-6 -30 0 -32 T0 -24'), 1.7, LIMA_COLORS.coral);
    piece(pen, circle(0, -2, 3), LIMA_COLORS.woodDark);
    piece(pen, new Path2D('M-12 -4 Q-9 -7 -9 -14 Q-8 -24 0 -24 T9 -14 Q9 -7 12 -4 Z'), '#f0b94c');
    line(pen, new Path2D('M-5 -10 Q-5 -18 -1 -20'), 2, '#fff0c0');
  },
  'ear-warmers'(pen) {
    line(pen, new Path2D('M-13 -11 Q-13 -29 0 -29 T13 -11'), 5, METAL.outline);
    line(pen, new Path2D('M-13 -11 Q-13 -29 0 -29 T13 -11'), 2.6, LIMA_COLORS.gold);
    for (const x of [-13, 13]) {
      // Soft wool, so the edge is a ring of small bumps.
      const wool = new Path2D();
      for (let i = 0; i < 8; i++) {
        const turn = (i / 8) * Math.PI * 2;
        wool.moveTo(x + Math.cos(turn) * 5 + 3.4, -8 + Math.sin(turn) * 5);
        wool.arc(x + Math.cos(turn) * 5, -8 + Math.sin(turn) * 5, 3.4, 0, Math.PI * 2);
      }
      line(pen, wool, 2.4, METAL.outline);
      pen.fillStyle = LIMA_COLORS.coral;
      pen.fill(wool);
      pen.fill(circle(x, -8, 5.5));
      pen.fillStyle = '#f09a80';
      pen.fill(circle(x - 1.5, -10, 2));
    }
  },
  tea(pen) {
    piece(pen, box(-10, -23, 20, 23, 2.5), '#3f8f86');
    piece(pen, box(-11, -28, 22, 6.4, 2.5), LIMA_COLORS.gold);
    piece(pen, box(-7.5, -18, 15, 12, 2), LIMA_COLORS.cream);
    // A leaf on the label.
    pen.fillStyle = '#3f8f86';
    pen.fill(new Path2D('M-4.5 -9 Q-5 -16 4.5 -15.4 Q5 -8 -4.5 -9Z'));
    line(pen, new Path2D('M-5.5 -8 L2.5 -13.6'), 1, LIMA_COLORS.cream);
  },
};

/** Draws one of them. Its foot is at 0, 0. */
export function drawKeepsake(pen: Pen, id: KeepsakeId): void {
  pen.save();
  DRAW[id](pen);
  pen.restore();
}
