import { css, rgb } from '../color';
import { addTagged } from '../honest';
import { DEPTH, type DrawTarget } from '../kit';
import { addLookout } from '../props';

const SIZE = { width: 1040, height: 420 };
/** Wide, flat arcs of light, from the inside out. */
const ARCS = [
  { wide: 250, tall: 190 },
  { wide: 370, tall: 285 },
  { wide: 500, tall: 385 },
] as const;

/** Bands of evening light standing over the horizon, all around the star. */
export const drawSunset: DrawTarget = ({ kit, x, y, world }) => {
  addLookout(kit, x + 40, y, true);

  const middle = SIZE.width / 2;
  const arcPath = ({ wide, tall }: { wide: number; tall: number }): Path2D => {
    const path = new Path2D();
    path.ellipse(middle, SIZE.height - 6, wide, tall, 0, Math.PI, Math.PI * 2);
    return path;
  };
  const outline = new Path2D();
  for (const arc of ARCS) outline.addPath(arcPath(arc));

  const images = addTagged(kit, {
    tag: 'theory',
    x: 0,
    y: 0,
    ...SIZE,
    depth: DEPTH.skyObjects + 1,
    outline,
    draw: (context) => {
      for (const arc of [...ARCS].reverse()) {
        const path = arcPath(arc);
        const light = context.createLinearGradient(0, SIZE.height - arc.tall, 0, SIZE.height);
        light.addColorStop(0, css(rgb('#ffcf96'), 0.02));
        light.addColorStop(1, css(rgb('#ff9a5a'), 0.2));
        context.fillStyle = light;
        context.fill(path);
        context.lineWidth = 1.6;
        context.strokeStyle = css(rgb('#ffe3bd'), 0.3);
        context.stroke(path);
      }
    },
  });
  for (const image of images) image.setScrollFactor(0).setOrigin(0.5, 1);

  /** The horizon on the screen, behind the first row of hills. */
  const horizon = 452;
  return {
    ring: () => ({ x: world.star().x + ARCS[1].wide * 0.72, y: horizon - 118, radius: 74 }),
    update(): void {
      for (const image of images) image.setPosition(world.star().x, horizon);
    },
  };
};
