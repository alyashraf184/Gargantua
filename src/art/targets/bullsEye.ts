import { addTagged } from '../honest';
import { DEPTH, ringInWorld, type DrawTarget } from '../kit';
import { METAL, plate, polygon, rod } from '../props';

const SIZE = { width: 150, height: 158 };
const DISC = { x: 75, y: 62, radius: 52 };
/** From the ice at the edge to the water in the middle. */
const RINGS = [
  [1, '#ffffff'], [0.82, '#d6f2f2'], [0.64, '#8fd8dc'], [0.46, '#2f95b4'], [0.24, '#17567e'],
] as const;
const ARROW = { width: 74, height: 26 };

/** A target for archers. It looks just like the planet would from above its ocean. */
export const drawBullsEye: DrawTarget = ({ kit, x, y }) => {
  const foot = SIZE.height - 6;
  const legs = [
    [{ x: DISC.x - 20, y: DISC.y }, { x: 24, y: foot }],
    [{ x: DISC.x + 20, y: DISC.y }, { x: 126, y: foot }],
    [{ x: DISC.x, y: DISC.y }, { x: DISC.x + 4, y: foot - 5 }],
  ] as const;
  const edge = new Path2D();
  edge.arc(DISC.x, DISC.y, DISC.radius, 0, Math.PI * 2);
  const outline = new Path2D();
  outline.addPath(edge);
  for (const [from, to] of legs) outline.addPath(polygon([[from.x, from.y], [to.x, to.y]], false));
  addTagged(kit, {
    tag: 'theory',
    x: x - SIZE.width / 2,
    y: y - foot,
    ...SIZE,
    depth: DEPTH.targets,
    outline,
    draw: (context) => {
      for (const [from, to] of legs) rod(context, from, to, 5, METAL.trim);
      plate(context, edge, '#ffffff');
      for (const [share, color] of RINGS) {
        context.beginPath();
        context.arc(DISC.x, DISC.y, (DISC.radius - 1) * share, 0, Math.PI * 2);
        context.fillStyle = color;
        context.fill();
      }
      // Light from above, and a small shine on the water.
      context.beginPath();
      context.arc(DISC.x, DISC.y, DISC.radius - 4, Math.PI * 1.15, Math.PI * 1.65);
      context.lineWidth = 3;
      context.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      context.stroke();
    },
  });

  // One arrow has hit the very middle. The other one did not.
  const arrows = [
    { x: 0, y: 0, turn: 0.16 },
    { x: 30, y: 22, turn: -0.12 },
  ].map((spot) => ({ ...spot, images: addArrow(kit, x + spot.x, y - foot + DISC.y + spot.y) }));

  return {
    ring: ringInWorld(x, y - foot + DISC.y, 74),
    update({ time }, closeness): void {
      const shake = kit.isStill() ? 0 : Math.sin(time * 38) * 0.03 * closeness * (0.5 + 0.5 * Math.sin(time * 1.1));
      for (const { turn, images } of arrows) {
        for (const image of images) image.setRotation(turn + shake);
      }
    },
  };
};

/** The tip is at the left end, deep inside the target. */
function addArrow(kit: Parameters<DrawTarget>[0]['kit'], x: number, y: number): ReturnType<typeof addTagged> {
  const { width, height } = ARROW;
  const middle = height / 2;
  const feathers = polygon([[50, middle], [57, 4], [72, 4], [66, middle], [72, height - 4], [57, height - 4]]);
  const outline = new Path2D();
  outline.addPath(polygon([[3, middle], [66, middle]], false));
  outline.addPath(feathers);
  return addTagged(kit, {
    tag: 'theory',
    x,
    y,
    width,
    height,
    depth: DEPTH.targets + 1,
    outline,
    draw: (context) => {
      plate(context, feathers, '#ff8f7c');
      rod(context, { x: 4, y: middle }, { x: 66, y: middle }, 3, METAL.shell);
    },
  }).map((image) => image.setOrigin(3 / width, 0.5));
}
