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
        // Both melt away toward the ground. From high up you can see below the
        // horizon, and a straight lower edge would look like a cut.
        const fade = (stops: readonly (readonly [at: number, color: string, solid: number])[]) => {
          const light = context.createLinearGradient(0, SIZE.height - arc.tall, 0, SIZE.height - 6);
          for (const [at, color, solid] of stops) light.addColorStop(at, css(rgb(color), solid));
          return light;
        };
        context.fillStyle = fade([[0, '#ffcf96', 0.02], [0.62, '#ff9a5a', 0.17], [1, '#ff9a5a', 0]]);
        context.fill(path);
        context.lineWidth = 1.6;
        context.strokeStyle = fade([[0, '#ffe3bd', 0.3], [0.7, '#ffe3bd', 0.3], [1, '#ffe3bd', 0]]);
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
