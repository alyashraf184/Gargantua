import { addTagged } from '../honest';
import { DEPTH, ringInWorld, type DrawTarget } from '../kit';
import { METAL, plate, polygon, rod } from '../props';

const SIZE = { width: 190, height: 150 };
/** Where each pot stands, how large it is, and the paint in it. The one in the middle is the right one. */
const POTS = [
  { at: 42, wide: 42, high: 40, color: '#8fd0ff' },
  { at: 96, wide: 58, high: 54, color: '#1f55c4' },
  { at: 148, wide: 40, high: 36, color: '#46a6b4' },
] as const;
/** From too pale to too dark, with a cross next to every color that was wrong. */
const TRIES = ['#bfe4ff', '#7ab8f4', '#1f55c4', '#13296a'] as const;

/** Three pots of paint and a board with samples. Somebody was looking for exactly the right blue. */
export const drawPaintPots: DrawTarget = ({ kit, x, y }) => {
  const { width, height } = SIZE;
  const foot = height - 6;
  const pots = POTS.map(({ at, wide, high, color }) => {
    const half = wide / 2;
    const body = polygon([[at - half, foot - high], [at + half, foot - high], [at + half * 0.84, foot], [at - half * 0.84, foot]]);
    const paint = new Path2D();
    paint.ellipse(at, foot - high, half, 6.5, 0, 0, Math.PI * 2);
    // What ran down on the outside.
    const drips = new Path2D();
    for (const [share, long] of [[-0.7, 14], [-0.25, 24], [0.3, 11], [0.72, 19]] as const) {
      drips.roundRect(at + half * share - 3.5, foot - high, 7, long * (high / 50) + 5, 3.5);
    }
    return { body, paint, drips, color };
  });
  const board = polygon([[62, 8], [176, 16], [172, 66], [58, 58]]);
  const legs = [[[84, 56], [72, foot - 4]], [[152, 62], [166, foot - 4]]] as const;
  const brush = [{ x: 112, y: foot - 64 }, { x: 128, y: foot - 104 }] as const;
  const outline = new Path2D();
  for (const part of [board, ...pots.flatMap(({ body, paint }) => [body, paint])]) outline.addPath(part);
  addTagged(kit, {
    tag: 'measured',
    x: x - width / 2,
    y: y - foot,
    ...SIZE,
    depth: DEPTH.targets,
    outline,
    draw: (context) => {
      for (const [from, to] of legs) rod(context, { x: from[0], y: from[1] }, { x: to[0], y: to[1] }, 4, METAL.shade);
      plate(context, board, METAL.shell);
      TRIES.forEach((color, i) => {
        const left = 70 + i * 25;
        const top = 18 + i * 1.8;
        const dab = new Path2D();
        dab.roundRect(left, top, 19, 22, 4);
        context.fillStyle = color;
        context.fill(dab);
        const isRight = i === 2;
        context.lineCap = 'round';
        context.lineWidth = 3;
        context.strokeStyle = isRight ? '#2c8f5c' : '#c4462e';
        context.beginPath();
        const [middle, low] = [left + 9.5, top + 31];
        if (isRight) {
          context.moveTo(middle - 6, low);
          context.lineTo(middle - 1.5, low + 5);
          context.lineTo(middle + 7, low - 5);
        } else {
          context.moveTo(middle - 4.5, low - 4);
          context.lineTo(middle + 4.5, low + 4);
          context.moveTo(middle + 4.5, low - 4);
          context.lineTo(middle - 4.5, low + 4);
        }
        context.stroke();
      });
      rod(context, brush[0], brush[1], 4.5, '#d9964e');
      for (const { body, paint, drips, color } of pots) {
        const tin = context.createLinearGradient(20, 0, 170, 0);
        tin.addColorStop(0, METAL.shell);
        tin.addColorStop(1, METAL.shade);
        plate(context, body, tin);
        context.save();
        context.clip(body);
        context.fillStyle = color;
        context.fill(drips);
        context.restore();
        plate(context, paint, color);
      }
      // The brush stands in the middle pot.
      rod(context, { x: 108, y: foot - 54 }, brush[0], 4.5, '#d9964e');
      context.beginPath();
      context.ellipse(94, foot - 56, 13, 2.4, 0, 0, Math.PI * 2);
      context.fillStyle = 'rgba(200, 228, 255, 0.55)';
      context.fill();
    },
  });
  return { ring: ringInWorld(x, y - 72, 88) };
};
