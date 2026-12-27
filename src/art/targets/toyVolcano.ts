import type Phaser from 'phaser';
import { createGlow } from '../glow';
import { addTagged } from '../honest';
import { DEPTH, ringInWorld, type DrawTarget } from '../kit';
import { METAL, plate, polygon } from '../props';
import { Random } from '../random';

const SIZE = { width: 190, height: 170 };
const FOAM = 16;
/** One small eruption, with a break after it. */
const SHOW = { seconds: 1.5, pause: 1.6 };

/** A volcano of paper and glue on a school table, with soda and vinegar inside. */
export const drawToyVolcano: DrawTarget = ({ kit, x, y }) => {
  const { width, height } = SIZE;
  const middle = width / 2;
  const foot = height - 6;
  const top = foot - 56;
  const board = new Path2D();
  board.roundRect(middle - 84, top - 9, 168, 12, 4);
  const legs = new Path2D();
  for (const side of [-1, 1]) {
    legs.addPath(polygon([
      [middle + side * 70, top + 2], [middle + side * 60, top + 2], [middle + side * 64, foot], [middle + side * 74, foot],
    ]));
  }
  const cone = polygon([
    [middle - 66, top - 8], [middle - 40, top - 38], [middle - 22, top - 78], [middle - 13, top - 90], [middle, top - 85],
    [middle + 13, top - 91], [middle + 24, top - 76], [middle + 40, top - 40], [middle + 66, top - 8],
  ]);
  const sauce = new Path2D();
  sauce.moveTo(middle - 13, top - 91);
  sauce.quadraticCurveTo(middle, top - 83, middle + 13, top - 91);
  sauce.bezierCurveTo(middle + 22, top - 72, middle + 18, top - 62, middle + 24, top - 50);
  sauce.bezierCurveTo(middle + 20, top - 40, middle + 13, top - 48, middle + 11, top - 60);
  sauce.bezierCurveTo(middle + 6, top - 66, middle + 5, top - 40, middle - 2, top - 28);
  sauce.bezierCurveTo(middle - 9, top - 24, middle - 9, top - 44, middle - 10, top - 62);
  sauce.bezierCurveTo(middle - 16, top - 62, middle - 18, top - 46, middle - 25, top - 50);
  sauce.bezierCurveTo(middle - 27, top - 62, middle - 18, top - 76, middle - 13, top - 91);
  sauce.closePath();
  const flag = polygon([[middle + 52, top - 34], [middle + 80, top - 28], [middle + 52, top - 20]]);
  const pole = polygon([[middle + 52, top - 36], [middle + 52, top - 6]], false);
  const outline = new Path2D();
  for (const part of [board, legs, cone, flag, pole]) outline.addPath(part);
  addTagged(kit, {
    tag: 'theory',
    x: x - middle,
    y: y - foot,
    ...SIZE,
    depth: DEPTH.targets,
    outline,
    draw: (context) => {
      plate(context, legs, METAL.shade);
      plate(context, cone, '#8a6a4c');
      // Somebody has glued on newspaper, and painted it green and brown.
      context.save();
      context.clip(cone);
      const random = new Random('toy volcano');
      for (let i = 0; i < 34; i++) {
        const [at, up] = [random.between(-64, 64), random.between(4, 88)];
        context.save();
        context.translate(middle + at, top - up);
        context.rotate(random.between(-0.7, 0.7));
        context.fillStyle = ['rgba(108, 150, 92, 0.65)', 'rgba(176, 134, 92, 0.6)', 'rgba(92, 66, 58, 0.5)'][i % 3] ?? '';
        context.fillRect(-11, -5, 22, 10);
        context.restore();
      }
      context.restore();
      plate(context, sauce, '#e4482e');
      context.lineWidth = 2.4;
      context.strokeStyle = 'rgba(255, 220, 160, 0.85)';
      context.beginPath();
      context.moveTo(middle - 17, top - 70);
      context.quadraticCurveTo(middle - 20, top - 62, middle - 21, top - 56);
      context.stroke();
      plate(context, board, METAL.shell);
      context.lineWidth = 2.6;
      context.strokeStyle = METAL.outline;
      context.stroke(pole);
      plate(context, flag, METAL.trim);
    },
  });

  const mouth = { x, y: y - (foot - top) - 88 };
  const random = new Random('toy foam');
  const foam = Array.from({ length: FOAM }, (_, i) => ({
    image: kit.stage.addPainted(createGlow(kit.scene, i % 3 ? 0xff8a5a : 0xfff0d8), DEPTH.targets + 1) as Phaser.GameObjects.Image,
    up: random.between(70, 128),
    across: random.between(-34, 34),
    late: random.between(0, 0.55),
  }));
  return {
    ring: ringInWorld(x, y - 84, 90),
    update({ time }, closeness): void {
      const isStill = kit.isStill();
      const now = isStill ? 0.6 : time % (SHOW.seconds + SHOW.pause);
      for (const { image, up, across, late } of foam) {
        const t = (now - late) / (SHOW.seconds - 0.55);
        const isThere = t > 0 && t < 1;
        image.setVisible(isThere);
        if (!isThere) continue;
        const height = up * (0.65 + 0.35 * closeness) * 4 * t * (1 - t) * 0.6 - 26 * t;
        image
          .setPosition(mouth.x + across * t, mouth.y - height)
          .setDisplaySize(22 - 8 * t, 22 - 8 * t)
          .setAlpha(0.95 * (1 - t * t));
      }
    },
  };
};
