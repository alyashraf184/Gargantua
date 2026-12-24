import Phaser from 'phaser';
import { addTagged } from '../honest';
import { DEPTH, ringInWorld, type DrawTarget } from '../kit';
import { METAL, plate, polygon, rod } from '../props';

const SIZE = { width: 120, height: 124 };
/** The top of the mast, where the little wind wheel turns. */
const MAST = { x: 78, y: 16 };
const LEGS = [
  [[62, 72], [36, 118]],
  [[62, 72], [64, 120]],
  [[62, 72], [92, 118]],
] as const;

/** A curious little machine that sniffs for air with a big horn. */
export const drawAirSampler: DrawTarget = ({ kit, x, y }) => {
  const left = x + 46 - SIZE.width / 2;
  const top = y - SIZE.height + 6;

  const horn = polygon([[44, 50], [44, 64], [10, 76], [10, 36]]);
  const mouth = new Path2D();
  mouth.ellipse(10, 56, 5, 20.5, 0, 0, Math.PI * 2);
  const body = new Path2D();
  body.roundRect(40, 38, 48, 36, 8);
  const mast = polygon([[MAST.x, 38], [MAST.x, MAST.y]], false);

  const outline = new Path2D();
  for (const part of [horn, mouth, body, mast, ...LEGS.map((leg) => polygon(leg, false))]) {
    outline.addPath(part);
  }

  addTagged(kit, {
    tag: 'theory',
    x: left,
    y: top,
    ...SIZE,
    depth: DEPTH.targets,
    outline,
    draw: (context) => {
      for (const [from, to] of LEGS) {
        rod(context, { x: from[0], y: from[1] }, { x: to[0], y: to[1] }, 3.4, METAL.shade);
      }
      rod(context, { x: MAST.x, y: 40 }, MAST, 2.4, METAL.shade);
      const brass = context.createLinearGradient(0, 36, 0, 76);
      brass.addColorStop(0, '#ffc37c');
      brass.addColorStop(1, '#b96a35');
      plate(context, horn, brass);
      plate(context, mouth, METAL.dark);
      const shell = context.createLinearGradient(40, 38, 60, 76);
      shell.addColorStop(0, METAL.shell);
      shell.addColorStop(1, METAL.shade);
      plate(context, body, shell);
      const screen = new Path2D();
      screen.roundRect(48, 45, 24, 17, 3);
      plate(context, screen, METAL.glass);
      context.beginPath();
      [54, 50, 57, 51, 56, 53].forEach((level, i) => context.lineTo(50.5 + i * 3.8, level));
      context.lineWidth = 1.5;
      context.strokeStyle = METAL.lamp;
      context.stroke();
      context.fillStyle = METAL.trim;
      context.fillRect(77, 47, 6, 4);
      context.fillRect(77, 54, 6, 4);
    },
  });

  // Two crossed arms with cups. Squeezing their width makes them seem to turn.
  const cups = new Path2D();
  cups.moveTo(4, 8);
  cups.lineTo(40, 8);
  cups.arc(5, 8, 4.4, 0, Math.PI * 2);
  cups.moveTo(43.4, 8);
  cups.arc(39, 8, 4.4, 0, Math.PI * 2);
  const wheels = [0, 1].map(() =>
    addTagged(kit, {
      tag: 'theory',
      x: left + MAST.x,
      y: top + MAST.y,
      width: 44,
      height: 16,
      depth: DEPTH.targets + 1,
      outline: cups,
      draw: (context) => plate(context, cups, METAL.trim),
    }).map((image) => image.setOrigin(0.5)),
  );

  return {
    ring: ringInWorld(left + 58, top + 62, 74),
    update({ time }): void {
      const turn = kit.isStill() ? 0.6 : time * 2.4 + Math.sin(time * 0.7) * 1.5;
      wheels.forEach((images, i) => {
        const squeeze = Math.cos(turn + (i * Phaser.Math.TAU) / 4);
        for (const image of images) image.setScale(squeeze, 1);
      });
    },
  };
};
