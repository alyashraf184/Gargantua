import { addTagged } from '../honest';
import { DEPTH, ringInWorld, type DrawTarget } from '../kit';
import { METAL, plate, polygon, rod } from '../props';

const SIZE = { width: 150, height: 236 };
const POLE = { x: 86, top: 10, half: 6, stripe: 19 };

/** A very long measuring pole in a hole. Somebody wanted to know how thick the ice is, and ran out of pole. */
export const drawIcePole: DrawTarget = ({ kit, x, y }) => {
  const left = x - POLE.x;
  const top = y - SIZE.height + 14;
  const ground = SIZE.height - 14;
  const pole = new Path2D();
  pole.roundRect(POLE.x - POLE.half, POLE.top, POLE.half * 2, ground - POLE.top + 6, 4);
  const legs = [
    [[POLE.x - 4, ground - 92], [30, ground + 2]],
    [[POLE.x + 4, ground - 92], [138, ground + 2]],
  ] as const;
  const collar = new Path2D();
  collar.roundRect(POLE.x - 13, ground - 102, 26, 15, 4);
  const hole = new Path2D();
  hole.ellipse(POLE.x, ground + 2, 22, 6, 0, 0, Math.PI * 2);
  const flag = polygon([[POLE.x - POLE.half, 18], [POLE.x - 50, 28], [POLE.x - POLE.half, 40]]);
  const spool = new Path2D();
  spool.arc(24, ground - 15, 15, 0, Math.PI * 2);
  const outline = new Path2D();
  for (const part of [pole, collar, hole, flag, spool]) outline.addPath(part);
  for (const leg of legs) outline.addPath(polygon(leg, false));

  addTagged(kit, {
    tag: 'theory',
    x: left,
    y: top,
    ...SIZE,
    depth: DEPTH.targets,
    outline,
    draw: (context) => {
      context.fillStyle = '#2c5f8e';
      context.fill(hole);
      context.lineWidth = 2.4;
      context.strokeStyle = '#ffffff';
      context.stroke(hole);
      plate(context, flag, METAL.trim);
      plate(context, pole, '#fffaf2');
      context.save();
      context.clip(pole);
      context.fillStyle = '#d6453c';
      for (let at = POLE.top; at < ground + 8; at += POLE.stripe * 2) {
        context.fillRect(POLE.x - POLE.half, at, POLE.half * 2, POLE.stripe);
      }
      context.fillStyle = 'rgba(60, 20, 60, 0.18)';
      context.fillRect(POLE.x - POLE.half, 0, POLE.half * 0.8, SIZE.height);
      context.restore();
      for (const [from, to] of legs) rod(context, { x: from[0], y: from[1] }, { x: to[0], y: to[1] }, 4, METAL.shade);
      plate(context, collar, METAL.shell);
      // The rest of the measuring tape. It was not long enough either.
      plate(context, spool, '#ffd257');
      context.lineWidth = 1.6;
      context.strokeStyle = METAL.outline;
      for (const radius of [10, 6]) {
        context.beginPath();
        context.arc(24, ground - 15, radius, 0, Math.PI * 2);
        context.stroke();
      }
      context.lineWidth = 3;
      context.strokeStyle = '#ffd257';
      context.beginPath();
      context.moveTo(38, ground - 5);
      context.quadraticCurveTo(54, ground + 4, 68, ground + 1);
      context.stroke();
    },
  });
  return { ring: ringInWorld(x - 4, y - 112, 104) };
};
