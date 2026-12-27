import { addTagged } from '../honest';
import { DEPTH, ringInWorld, type DrawTarget } from '../kit';
import { METAL, plate, polygon, rod } from '../props';

const MAST = { width: 70, height: 128 };
const HUB = { x: 35, y: 14 };
const WHEEL = 92;
const SAILS = 6;
const COLORS = ['#e2603f', '#f7ead6', '#f0b04c', '#f7ead6', '#7f78c8', '#f7ead6'];

/** A pinwheel on a mast. It has been waiting for a long time for a real answer. */
export const drawWindGauge: DrawTarget = ({ kit, x, y }) => {
  const left = x + 38 - HUB.x;
  const top = y - MAST.height + 5;
  const legs = [
    [[35, 82], [12, 122]],
    [[35, 82], [58, 122]],
  ] as const;
  const pole = polygon([[HUB.x, HUB.y], [35, 123]], false);
  const box = new Path2D();
  box.roundRect(22, 64, 26, 24, 5);
  const outline = new Path2D();
  for (const part of [pole, box, ...legs.map((leg) => polygon(leg, false))]) outline.addPath(part);
  addTagged(kit, {
    tag: 'theory',
    x: left,
    y: top,
    ...MAST,
    depth: DEPTH.targets,
    outline,
    draw: (context) => {
      for (const [from, to] of legs) {
        rod(context, { x: from[0], y: from[1] }, { x: to[0], y: to[1] }, 3, METAL.shade);
      }
      rod(context, HUB, { x: 35, y: 122 }, 4.4, METAL.shell);
      plate(context, box, METAL.trim);
      // A question mark, because nobody knows the answer yet.
      context.lineCap = 'round';
      context.lineWidth = 2.6;
      context.strokeStyle = METAL.outline;
      context.beginPath();
      context.arc(35, 72.5, 3.8, Math.PI, Math.PI * 2.3);
      context.lineTo(35, 79);
      context.stroke();
      context.fillStyle = METAL.outline;
      context.beginPath();
      context.arc(35, 83.4, 1.7, 0, Math.PI * 2);
      context.fill();
    },
  });

  const middle = WHEEL / 2;
  /** One paper sail: a triangle whose corner is folded to the middle. */
  const sail = (angle: number): Path2D => {
    const at = (turn: number, reach: number): [number, number] => [
      middle + Math.cos(angle + turn) * reach,
      middle + Math.sin(angle + turn) * reach,
    ];
    const path = new Path2D();
    path.moveTo(middle, middle);
    path.lineTo(...at(0, 42));
    path.quadraticCurveTo(...at(0.42, 40), ...at(0.62, 26));
    path.closePath();
    return path;
  };
  const sails = COLORS.slice(0, SAILS).map((color, i) => ({ color, path: sail((i / SAILS) * Math.PI * 2) }));
  const edges = new Path2D();
  for (const { path } of sails) edges.addPath(path);
  const wheel = addTagged(kit, {
    tag: 'theory',
    x: left + HUB.x,
    y: top + HUB.y,
    width: WHEEL,
    height: WHEEL,
    depth: DEPTH.targets + 1,
    outline: edges,
    draw: (context) => {
      for (const { color, path } of sails) plate(context, path, color);
      const knob = new Path2D();
      knob.arc(middle, middle, 5, 0, Math.PI * 2);
      plate(context, knob, METAL.shell);
    },
  }).map((image) => image.setOrigin(0.5));

  let turn = 0.2;
  let pace = 1;
  return {
    ring: ringInWorld(x + 34, y - 82, 74),
    update({ seconds, gust }): void {
      if (kit.isStill()) return;
      pace += (1.6 + gust * 9 - pace) * (1 - Math.exp(-1.4 * seconds));
      turn += pace * seconds;
      for (const image of wheel) image.setRotation(turn);
    },
  };
};
