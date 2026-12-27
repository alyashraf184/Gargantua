import type Phaser from 'phaser';
import { addTagged } from '../honest';
import { DEPTH, ringInWorld, type DrawTarget } from '../kit';
import { METAL, plate, polygon } from '../props';
import { Random } from '../random';

const SIZE = { width: 180, height: 220 };
const DROP = { width: 8, height: 20 };
const DROPS = 18;
/** Heights above the ground: where the drops leave the cloud, and where they hit the umbrella. */
const RAIN = { from: 168, to: 112 };

/** A little cloud that hangs on a pole, and rains on an umbrella all day long. */
export const drawUmbrella: DrawTarget = ({ kit, x, y }) => {
  const { width, height } = SIZE;
  const middle = width / 2;
  const foot = height - 6;
  const cloud = new Path2D();
  cloud.moveTo(middle - 52, foot - 164);
  cloud.bezierCurveTo(middle - 78, foot - 166, middle - 72, foot - 196, middle - 44, foot - 192);
  cloud.bezierCurveTo(middle - 34, foot - 216, middle + 4, foot - 216, middle + 12, foot - 196);
  cloud.bezierCurveTo(middle + 32, foot - 208, middle + 56, foot - 196, middle + 50, foot - 182);
  cloud.bezierCurveTo(middle + 74, foot - 182, middle + 72, foot - 162, middle + 52, foot - 164);
  cloud.closePath();
  const pole = polygon([[middle + 66, foot - 2], [middle + 62, foot - 176], [middle + 67, foot - 176], [middle + 72, foot - 2]]);
  const roof = new Path2D();
  roof.moveTo(middle - 64, foot - 78);
  roof.bezierCurveTo(middle - 54, foot - 116, middle - 22, foot - 122, middle, foot - 122);
  roof.bezierCurveTo(middle + 22, foot - 122, middle + 48, foot - 114, middle + 56, foot - 78);
  for (const [from, to] of [[56, 26], [26, -4], [-4, -34], [-34, -64]] as const) {
    roof.quadraticCurveTo(middle + (from + to) / 2, foot - 92, middle + to, foot - 78);
  }
  roof.closePath();
  const stick = new Path2D();
  stick.moveTo(middle - 4, foot - 128);
  stick.lineTo(middle - 4, foot - 14);
  stick.quadraticCurveTo(middle - 4, foot - 2, middle - 15, foot - 3);
  stick.quadraticCurveTo(middle - 22, foot - 5, middle - 20, foot - 13);
  const stripes = new Path2D();
  for (const to of [-34, -4, 26]) {
    stripes.moveTo(middle - 3, foot - 121);
    stripes.quadraticCurveTo(middle + to * 0.75, foot - 112, middle + to, foot - 78);
  }
  const outline = new Path2D();
  for (const part of [cloud, pole, roof, stick]) outline.addPath(part);
  addTagged(kit, {
    tag: 'theory',
    x: x - middle,
    y: y - foot,
    ...SIZE,
    depth: DEPTH.targets,
    outline,
    draw: (context) => {
      plate(context, pole, METAL.shade);
      const gray = context.createLinearGradient(0, foot - 214, 0, foot - 160);
      gray.addColorStop(0, '#f4eef4');
      gray.addColorStop(1, '#8f8ba6');
      plate(context, cloud, gray);
      context.lineCap = 'round';
      for (const [thickness, color] of [[7, METAL.outline], [3.4, METAL.trim]] as const) {
        context.lineWidth = thickness;
        context.strokeStyle = color;
        context.stroke(stick);
      }
      plate(context, roof, '#3f9ea6');
      context.save();
      context.clip(roof);
      // Every second part has another color.
      context.fillStyle = '#ffe1b0';
      for (const [from, to] of [[-64, -34], [-4, 26]] as const) {
        const part = new Path2D();
        part.moveTo(middle - 3, foot - 124);
        part.quadraticCurveTo(middle + from * 0.75, foot - 112, middle + from, foot - 76);
        part.lineTo(middle + to, foot - 76);
        part.quadraticCurveTo(middle + to * 0.75, foot - 112, middle - 3, foot - 124);
        context.fill(part);
      }
      context.restore();
      context.lineWidth = 1.8;
      context.strokeStyle = METAL.outline;
      context.stroke(stripes);
      context.lineWidth = 3;
      context.stroke(roof);
    },
  });

  const random = new Random('umbrella rain');
  const shape = polygon([[DROP.width / 2, 2], [DROP.width / 2, DROP.height - 3]], false);
  const drops = Array.from({ length: DROPS }, (_, i) => ({
    images: addTagged(kit, {
      tag: 'theory',
      x: 0,
      y: 0,
      ...DROP,
      depth: DEPTH.targets + 1,
      outline: shape,
      draw: (context) => {
        context.lineCap = 'round';
        context.lineWidth = 3;
        context.strokeStyle = '#9fe4f4';
        context.stroke(shape);
      },
    }).map((image: Phaser.GameObjects.Image) => image.setOrigin(0.5)),
    across: random.between(-52, 46),
    start: i / DROPS,
  }));
  return {
    ring: ringInWorld(x, y - 112, 104),
    update({ time }): void {
      const isStill = kit.isStill();
      for (const { images, across, start } of drops) {
        const t = ((isStill ? 0 : time * 1.5) + start * 3.7) % 1;
        // Closer to its edge, the umbrella is lower, so the drops fall farther there.
        const end = RAIN.to - (Math.abs(across + 4) / 60) ** 2 * 24;
        const up = RAIN.from - (RAIN.from - end) * t * (0.55 + 0.45 * t);
        for (const image of images) image.setPosition(x + across, y - up).setAlpha(Math.min(1, t * 6, (1 - t) * 6));
      }
    },
  };
};
