import { addTagged } from '../honest';
import { DEPTH, ringInWorld, type DrawTarget } from '../kit';
import { METAL, plate, polygon, rod } from '../props';

const SIZE = { width: 148, height: 128 };
const LINE = { left: 12, right: 136, y: 18, sag: 9 };
const CLOTH = { left: 30, right: 118, top: 24, bottom: 96 };
/** Where the cold comes in. */
const HOLES = [[52, 46, 9], [88, 40, 6], [96, 66, 12], [62, 76, 7], [42, 66, 5]] as const;
const STRIPES = ['#5f8fb8', '#f4e9d8', '#d86a4c', '#f4e9d8', '#5f8fb8', '#f4e9d8', '#d86a4c'] as const;

/** A blanket full of holes on a washing line. No wind ever moves it. */
export const drawTornBlanket: DrawTarget = ({ kit, x, y }) => {
  const left = x - SIZE.width / 2;
  const top = y - SIZE.height + 6;
  const foot = SIZE.height - 4;

  const line = new Path2D();
  line.moveTo(LINE.left, LINE.y);
  line.quadraticCurveTo(SIZE.width / 2, LINE.y + LINE.sag * 2, LINE.right, LINE.y);
  const cloth = new Path2D();
  cloth.moveTo(CLOTH.left, CLOTH.top + 1);
  cloth.quadraticCurveTo(SIZE.width / 2, CLOTH.top + 7, CLOTH.right, CLOTH.top + 1);
  cloth.lineTo(CLOTH.right + 3, CLOTH.bottom - 14);
  // The lower end has seen better days.
  for (const [dx, dy] of [[-10, 8], [-17, -2], [-27, 14], [-38, 2], [-52, 12], [-60, -4], [-74, 9]] as const) {
    cloth.lineTo(CLOTH.right + dx, CLOTH.bottom + dy);
  }
  cloth.lineTo(CLOTH.left - 3, CLOTH.bottom - 8);
  cloth.closePath();
  const holes = new Path2D();
  for (const [across, down, size] of HOLES) {
    holes.moveTo(across + size, down);
    holes.ellipse(across, down, size, size * 0.86, 0.4, 0, Math.PI * 2);
  }
  const posts = polygon([[LINE.left, LINE.y - 6], [LINE.left, foot]], false);
  posts.addPath(polygon([[LINE.right, LINE.y - 6], [LINE.right, foot]], false));
  const outline = new Path2D();
  for (const part of [posts, line, cloth, holes]) outline.addPath(part);

  addTagged(kit, {
    tag: 'measured',
    x: left,
    y: top,
    ...SIZE,
    depth: DEPTH.targets,
    outline,
    draw: (context) => {
      plate(context, cloth, STRIPES[1]);
      context.save();
      context.clip(cloth);
      const height = (CLOTH.bottom + 16 - CLOTH.top) / STRIPES.length;
      STRIPES.forEach((color, i) => {
        context.fillStyle = color;
        context.fillRect(0, CLOTH.top + i * height, SIZE.width, height + 0.5);
      });
      // Folds, from the line downward.
      for (const across of [46, 74, 101]) {
        const fold = context.createLinearGradient(across - 9, 0, across + 9, 0);
        fold.addColorStop(0, 'rgba(50, 24, 60, 0)');
        fold.addColorStop(0.5, 'rgba(50, 24, 60, 0.28)');
        fold.addColorStop(1, 'rgba(50, 24, 60, 0)');
        context.fillStyle = fold;
        context.fillRect(across - 9, 0, 18, SIZE.height);
      }
      context.restore();
      context.lineWidth = 4.5;
      context.strokeStyle = METAL.outline;
      context.stroke(holes);
      // Real holes: whatever is behind the blanket shows through.
      context.globalCompositeOperation = 'destination-out';
      context.fill(holes);
      context.globalCompositeOperation = 'source-over';
      for (const across of [LINE.left, LINE.right]) {
        rod(context, { x: across, y: LINE.y - 6 }, { x: across, y: foot }, 5, METAL.shade);
      }
      context.lineWidth = 2;
      context.strokeStyle = METAL.shell;
      context.stroke(line);
      context.fillStyle = METAL.trim;
      for (const across of [CLOTH.left + 8, SIZE.width / 2, CLOTH.right - 8]) {
        context.fillRect(across - 2.5, LINE.y + 1, 5, 13);
      }
    },
  });

  return { ring: ringInWorld(x, top + 58, 72) };
};
