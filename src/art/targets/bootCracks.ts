import { css, rgb } from '../color';
import type { Point } from '../field';
import { ringInWorld, type DrawTarget } from '../kit';
import { Random } from '../random';
import { Trail } from '../trail';

const WIDTH = 78;
const HEIGHT = 54;
/** Here is the ground in the picture. The lines need a little room above it. */
const GROUND_Y = 12;
const VARIATIONS = 5;
/** Rock that is already broken here does not break again. Otherwise the ground turns into a bird's nest. */
const APART = 64;

/** The ground breaks a little under every step, because you weigh so much here. */
export const drawBootCracks: DrawTarget = ({ kit, x, y }) => {
  const random = new Random('boot cracks');
  const pictures = Array.from({ length: VARIATIONS }, () => {
    const cracks = growCracks(random);
    return kit.pictures.paint(WIDTH, HEIGHT, (context) => {
      context.lineCap = 'round';
      context.lineJoin = 'round';
      for (const [width, color] of [
        [9, css(rgb('#ff7a1e'), 0.13)],
        [5, '#140a0b'],
        [1.5, '#ff9a3c'],
      ] as const) {
        context.lineWidth = width;
        context.strokeStyle = color;
        context.stroke(cracks);
      }
      // Deeper down the cracks fade out.
      context.globalCompositeOperation = 'destination-in';
      const fade = context.createLinearGradient(0, 0, 0, HEIGHT);
      fade.addColorStop(0.5, css(rgb('#000000'), 1));
      fade.addColorStop(1, css(rgb('#000000'), 0));
      context.fillStyle = fade;
      context.fillRect(0, 0, WIDTH, HEIGHT);
    });
  });

  const trail = new Trail(kit, { x, y }, { pictures, reach: 280, most: 40, sink: HEIGHT / 2 - GROUND_Y, apart: APART });
  // Somebody heavy was here before: a few cracks to notice from far away.
  for (const offset of [-78, 6, 84]) trail.addMark(x + offset);
  return {
    ring: (moment) => ringInWorld(trail.middle.x, trail.middle.y - 8, 50)(moment),
    update: (moment) => trail.update(moment),
  };
};

/** A few jagged lines that start under the boot and run down into the rock. */
function growCracks(random: Random): Path2D {
  const path = new Path2D();
  const grow = (from: Point, angle: number, steps: number): void => {
    let at = from;
    path.moveTo(at.x, at.y);
    for (let step = 0; step < steps; step++) {
      // Zigzagging around the main direction is what makes it look like rock.
      const turn = angle + (step % 2 ? 0.55 : -0.55) + random.between(-0.25, 0.25);
      const length = random.between(6, 10);
      at = { x: at.x + Math.cos(turn) * length, y: at.y + Math.sin(turn) * length };
      path.lineTo(at.x, at.y);
      if (step === 1 && steps > 3) grow(at, angle + random.pick([-0.8, 0.8]), 2);
      path.moveTo(at.x, at.y);
    }
  };
  const start = { x: WIDTH / 2, y: GROUND_Y };
  grow(start, random.between(1.3, 1.85), 5);
  grow(start, random.between(0.25, 0.5), 4);
  grow(start, Math.PI - random.between(0.25, 0.5), 4);
  return path;
}
