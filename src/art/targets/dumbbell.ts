import { addTagged } from '../honest';
import { DEPTH, ringInWorld, type DrawTarget } from '../kit';
import { METAL, plate, polygon } from '../props';

const RACK = { width: 150, height: 100 };
const BAR = { width: 236, height: 96, middle: 26 };
/** From the ground to the bar. */
const HANDS = 82;

/** Weights on a rack. Everything is so heavy here that the bar bends. */
export const drawDumbbell: DrawTarget = ({ kit, x, y }) => {
  const foot = RACK.height - 6;
  const middle = RACK.width / 2;
  const posts = new Path2D();
  const feet = new Path2D();
  for (const side of [-1, 1]) {
    const at = middle + side * 42;
    posts.addPath(polygon([[at - 5, foot - 4], [at - 4, 14], [at + 4, 14], [at + 5, foot - 4]]));
    // The bar lies in a small fork.
    posts.addPath(polygon([[at - 10, 6], [at - 6, 6], [at - 4, 15], [at + 4, 15], [at + 6, 6], [at + 10, 6], [at + 7, 21], [at - 7, 21]]));
    feet.roundRect(at - 20, foot - 7, 40, 9, 4);
  }
  const strut = polygon([[middle - 42, foot - 26], [middle + 42, foot - 26], [middle + 42, foot - 20], [middle - 42, foot - 20]]);
  const outline = new Path2D();
  for (const part of [posts, feet, strut]) outline.addPath(part);
  addTagged(kit, {
    tag: 'measured',
    x: x - middle,
    y: y - foot,
    ...RACK,
    depth: DEPTH.targets,
    outline,
    draw: (context) => {
      plate(context, strut, METAL.shade);
      plate(context, posts, METAL.shell);
      plate(context, feet, METAL.trim);
    },
  });

  const bar = addTagged(kit, {
    tag: 'measured',
    x,
    y: y - HANDS,
    width: BAR.width,
    height: BAR.height,
    depth: DEPTH.targets + 1,
    outline: new Path2D(),
    draw: (context) => {
      const { width, middle: top } = BAR;
      const center = width / 2;
      const rod = new Path2D();
      rod.moveTo(6, top + 32);
      rod.quadraticCurveTo(46, top + 4, center - 42, top);
      rod.quadraticCurveTo(center, top - 5, center + 42, top);
      rod.quadraticCurveTo(width - 46, top + 4, width - 6, top + 32);
      context.lineCap = 'round';
      for (const [thickness, color] of [[9, METAL.outline], [5, METAL.shade]] as const) {
        context.lineWidth = thickness;
        context.strokeStyle = color;
        context.stroke(rod);
      }
      // The discs hang where the bar bends, so they lean outward.
      for (const side of [-1, 1]) {
        for (const [away, drop, tall, color, turn] of [
          [78, 7, 62, '#3f9ea6', 0.3], [91, 13, 54, '#ff9c86', 0.42], [102, 20, 40, '#ffe1b0', 0.54],
        ] as const) {
          const disc = new Path2D();
          disc.roundRect(-6, -tall / 2, 12, tall, 5);
          context.save();
          context.translate(center + side * away, top + drop);
          context.rotate(side * turn);
          plate(context, disc, color);
          context.fillStyle = 'rgba(255, 255, 255, 0.45)';
          context.fillRect(-3.5, -tall / 2 + 5, 2.5, tall - 12);
          context.restore();
        }
      }
    },
  }).map((image) => image.setOrigin(0.5, BAR.middle / BAR.height));

  return {
    ring: ringInWorld(x, y - 66, 84),
    update({ time }, closeness): void {
      // It still swings a little, as if somebody had just put it down.
      const swing = kit.isStill() ? 0 : Math.sin(time * 5.2) * (0.03 + 0.05 * closeness);
      for (const image of bar) image.setScale(1, 1 + swing);
    },
  };
};
