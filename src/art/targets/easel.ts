import type Phaser from 'phaser';
import { createGlow } from '../glow';
import { addTagged } from '../honest';
import { DEPTH, ringInWorld, type DrawTarget } from '../kit';
import { METAL, plate, polygon, rod } from '../props';
import { Random } from '../random';

const SIZE = { width: 132, height: 150 };
const CANVAS = { x: 20, y: 14, width: 88, height: 74 };
const STAR = { x: 78, y: 40, radius: 13 };

/** A painter's stand with a picture of the sky. The only empty tube is the black one. */
export const drawEasel: DrawTarget = ({ kit, x, y }) => {
  const left = x - SIZE.width / 2;
  const top = y - SIZE.height + 6;
  const foot = SIZE.height - 5;
  const middle = CANVAS.x + CANVAS.width / 2;

  const legs = [[[middle, 6], [24, foot]], [[middle, 6], [104, foot]], [[middle, 6], [middle + 4, foot - 14]]] as const;
  const sheet = new Path2D();
  sheet.rect(CANVAS.x, CANVAS.y, CANVAS.width, CANVAS.height);
  const shelf = new Path2D();
  shelf.roundRect(CANVAS.x - 6, CANVAS.y + CANVAS.height, CANVAS.width + 12, 8, 3);
  const tube = polygon([[70, foot - 2], [72, foot - 13], [88, foot - 11], [92, foot - 7], [87, foot - 1]]);
  const outline = new Path2D();
  for (const part of [sheet, shelf, tube, ...legs.map((leg) => polygon(leg, false))]) outline.addPath(part);
  addTagged(kit, {
    tag: 'theory',
    x: left,
    y: top,
    ...SIZE,
    depth: DEPTH.targets,
    outline,
    draw: (context) => {
      for (const [from, to] of legs) rod(context, { x: from[0], y: from[1] }, { x: to[0], y: to[1] }, 4.5, '#b98464');
      plate(context, sheet, '#07050c');
      context.save();
      context.clip(sheet);
      const random = new Random('painted stars');
      for (let i = 0; i < 26; i++) {
        const across = random.between(CANVAS.x + 3, CANVAS.x + CANVAS.width - 3);
        const down = random.between(CANVAS.y + 3, CANVAS.y + CANVAS.height - 16);
        if (Math.hypot(across - STAR.x, down - STAR.y) < STAR.radius + 5) continue;
        context.fillStyle = i % 4 === 0 ? '#ffd9a8' : '#f4f0ff';
        context.beginPath();
        context.arc(across, down, random.between(0.6, 1.5), 0, Math.PI * 2);
        context.fill();
      }
      context.beginPath();
      context.arc(STAR.x, STAR.y, STAR.radius, 0, Math.PI * 2);
      context.fillStyle = '#ee6238';
      context.fill();
      context.beginPath();
      context.arc(STAR.x - 2, STAR.y - 2, STAR.radius * 0.6, 0, Math.PI * 2);
      context.fillStyle = '#ffa468';
      context.fill();
      // The hills below the sky are only a sketch. The painter ran out of time.
      context.beginPath();
      context.moveTo(CANVAS.x, 78);
      context.quadraticCurveTo(CANVAS.x + 24, 64, CANVAS.x + 46, 75);
      context.quadraticCurveTo(CANVAS.x + 66, 66, CANVAS.x + CANVAS.width, 77);
      context.lineTo(CANVAS.x + CANVAS.width, 100);
      context.lineTo(CANVAS.x, 100);
      context.closePath();
      context.fillStyle = '#c97a52';
      context.fill();
      context.restore();
      context.lineWidth = 3;
      context.strokeStyle = METAL.shell;
      context.stroke(sheet);
      plate(context, shelf, '#d8bd9e');
      plate(context, tube, METAL.shell);
      context.fillStyle = '#0c0812';
      context.fill(polygon([[86, foot - 11], [92, foot - 7], [87, foot - 1], [81, foot - 2]]));
      context.beginPath();
      context.ellipse(86, foot, 8, 2.6, 0, 0, Math.PI * 2);
      context.fill();
    },
  });
  const shine: Phaser.GameObjects.Image = kit.stage
    .addPainted(createGlow(kit.scene, 0xff7a4a, left + STAR.x, top + STAR.y), DEPTH.targets + 1)
    .setDisplaySize(96, 96);

  return {
    ring: ringInWorld(x, top + 60, 72),
    update({ time }, closeness): void {
      const breath = kit.isStill() ? 0 : Math.sin(time * 2) * 0.1;
      shine.setAlpha(closeness * (0.6 + breath));
    },
  };
};
