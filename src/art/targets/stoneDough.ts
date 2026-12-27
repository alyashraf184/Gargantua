import { addTagged } from '../honest';
import { DEPTH, ringInWorld, type DrawTarget } from '../kit';
import { METAL, plate, polygon } from '../props';

const DOUGH = { width: 150, height: 110 };
const CLAMP = { width: 74, height: 124 };
/** From the ground to the middle of the dough. */
const HANDS = 74;
/** How far the clamps are from the middle, and how far they move. */
const REACH = { usual: 74, pull: 15 };

/** Two clamps that pull at a ball of soft stone, let go, and pull again. */
export const drawStoneDough: DrawTarget = ({ kit, x, y }) => {
  const { width, height } = DOUGH;
  const ball = new Path2D();
  ball.ellipse(width / 2, height / 2, width / 2 - 8, height / 2 - 12, 0, 0, Math.PI * 2);
  const dough = addTagged(kit, {
    tag: 'theory',
    x,
    y: y - HANDS,
    ...DOUGH,
    depth: DEPTH.targets,
    outline: ball,
    draw: (context) => {
      context.lineWidth = 5;
      context.strokeStyle = '#4a2436';
      context.stroke(ball);
      // It is hottest in the middle, where it gets kneaded the most.
      for (const [share, color] of [
        [1, '#7a4a56'], [0.86, '#a5603c'], [0.7, '#d0742f'], [0.54, '#ee9a3a'], [0.36, '#ffc85a'], [0.18, '#fff0b0'],
      ] as const) {
        context.beginPath();
        context.ellipse(width / 2, height / 2, (width / 2 - 8) * share, (height / 2 - 12) * share, 0, 0, Math.PI * 2);
        context.fillStyle = color;
        context.fill();
      }
      context.lineWidth = 3;
      context.strokeStyle = 'rgba(255, 236, 200, 0.7)';
      context.beginPath();
      context.ellipse(width / 2, height / 2, width / 2 - 15, height / 2 - 18, 0, 1.15 * Math.PI, 1.6 * Math.PI);
      context.stroke();
    },
  }).map((image) => image.setOrigin(0.5));

  const foot = CLAMP.height - 6;
  const base = new Path2D();
  base.roundRect(8, foot - 9, 46, 11, 4);
  const post = polygon([[20, foot - 8], [24, 42], [36, 42], [40, foot - 8]]);
  const jaws = new Path2D();
  jaws.addPath(polygon([[18, 34], [52, 22], [68, 30], [66, 37], [50, 34], [40, 44], [22, 48]]));
  jaws.addPath(polygon([[22, 48], [40, 50], [50, 62], [66, 60], [68, 67], [50, 76], [18, 62]]));
  const outline = new Path2D();
  for (const part of [base, post, jaws]) outline.addPath(part);
  const clamps = [-1, 1].map((side) => ({
    side,
    images: addTagged(kit, {
      tag: 'theory',
      x: 0,
      y: y - foot,
      ...CLAMP,
      depth: DEPTH.targets + 1,
      outline,
      draw: (context) => {
        plate(context, post, METAL.shade);
        plate(context, base, METAL.trim);
        plate(context, jaws, METAL.shell);
        context.beginPath();
        context.arc(28, 48, 5, 0, Math.PI * 2);
        context.fillStyle = METAL.trim;
        context.fill();
      },
      // The jaws point to the right, so the clamp on the right side is a mirror image.
    }).map((image) => image.setOrigin(0.5, 0).setFlipX(side === 1)),
  }));

  return {
    ring: ringInWorld(x, y - HANDS + 4, 92),
    update({ time }, closeness): void {
      // It pulls slowly, and lets go a bit faster.
      const pull = kit.isStill() ? 0.4 : (0.5 + 0.5 * Math.sin(time * 2.1 + 0.6 * Math.sin(time * 2.1))) * (0.7 + 0.3 * closeness);
      for (const image of dough) image.setScale(0.72 + 0.26 * pull, 0.96 - 0.24 * pull);
      for (const { side, images } of clamps) {
        for (const image of images) image.setX(x + side * (REACH.usual + REACH.pull * pull));
      }
    },
  };
};
