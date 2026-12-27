import type Phaser from 'phaser';
import { addTagged } from '../honest';
import { DEPTH, ringInWorld, type DrawTarget } from '../kit';
import { METAL, plate, polygon, rod } from '../props';

const MAST = { width: 96, height: 176 };
const VANE = { width: 190, height: 132, pivot: { x: 84, y: 104 } };

/** A rooster of copper that holds on to its arrow with both feet. Its tail has not hung down for a billion years. */
export const drawWeatherVane: DrawTarget = ({ kit, x, y }) => {
  const foot = MAST.height - 6;
  const middle = MAST.width / 2;
  // The wind has bent the mast long ago.
  const mast = new Path2D();
  mast.moveTo(middle - 14, foot);
  mast.quadraticCurveTo(middle - 14, 70, middle + 8, 12);
  const base = polygon([[middle - 40, foot], [middle - 30, foot - 14], [middle + 2, foot - 14], [middle + 12, foot]]);
  const cross = polygon([[middle - 32, 72], [middle + 20, 60]], false);
  const outline = new Path2D();
  for (const part of [mast, base, cross]) outline.addPath(part);
  addTagged(kit, {
    tag: 'measured',
    x: x - middle,
    y: y - foot,
    ...MAST,
    depth: DEPTH.targets,
    outline,
    draw: (context) => {
      context.lineCap = 'round';
      for (const [thickness, color] of [[9, METAL.outline], [6, METAL.shade]] as const) {
        context.lineWidth = thickness;
        context.strokeStyle = color;
        context.stroke(mast);
      }
      rod(context, { x: middle - 32, y: 72 }, { x: middle + 20, y: 60 }, 3.4, METAL.shade);
      for (const [ball, color] of [[{ x: middle - 32, y: 72 }, '#e2603f'], [{ x: middle + 20, y: 60 }, '#5fc9bd']] as const) {
        const end = new Path2D();
        end.arc(ball.x, ball.y, 6, 0, Math.PI * 2);
        plate(context, end, color);
      }
      plate(context, base, METAL.shade);
    },
  });

  const { width, height, pivot } = VANE;
  const arrow = polygon([[14, 98], [150, 98], [150, 90], [178, 102], [150, 114], [150, 106], [14, 106]]);
  const body = new Path2D();
  body.moveTo(118, 34);
  body.bezierCurveTo(126, 44, 122, 74, 100, 82);
  body.bezierCurveTo(84, 88, 62, 80, 54, 62);
  body.bezierCurveTo(72, 66, 92, 60, 100, 40);
  body.quadraticCurveTo(104, 24, 114, 24);
  body.closePath();
  // Painted with its beak to the right, and then turned around. So it looks into the wind.
  const tail = new Path2D();
  for (const [toX, toY, bend] of [[8, 34, 4], [2, 52, 16], [10, 70, 30]] as const) {
    tail.moveTo(66, 58 + bend * 0.4);
    tail.quadraticCurveTo(36, toY - 12, toX, toY);
    tail.quadraticCurveTo(38, toY + 6, 68, 70 + bend * 0.2);
    tail.closePath();
  }
  const comb = polygon([[104, 26], [98, 12], [108, 17], [112, 6], [118, 17], [126, 12], [122, 28]]);
  const beak = polygon([[120, 30], [136, 37], [120, 41]]);
  const legs = [[[88, 82], [84, 98]], [[100, 80], [102, 98]]] as const;
  const shape = new Path2D();
  for (const part of [arrow, tail, comb, beak, body]) shape.addPath(part);
  const vane = addTagged(kit, {
    tag: 'measured',
    x: x + 8,
    y: y - foot + 12,
    width,
    height,
    depth: DEPTH.targets + 1,
    outline: shape,
    draw: (context) => {
      plate(context, arrow, METAL.trim);
      for (const [from, to] of legs) rod(context, { x: from[0], y: from[1] }, { x: to[0], y: to[1] }, 3, '#f0c552');
      plate(context, tail, '#5fc9bd');
      plate(context, comb, '#e2603f');
      plate(context, beak, '#f0c552');
      const copper = context.createLinearGradient(0, 24, 0, 86);
      copper.addColorStop(0, '#ffd9a0');
      copper.addColorStop(1, '#c4633c');
      plate(context, body, copper);
      // One tired eye, half closed.
      context.beginPath();
      context.arc(113, 33, 4.4, 0, Math.PI * 2);
      context.fillStyle = '#fffaf0';
      context.fill();
      context.beginPath();
      context.arc(114, 34.4, 2, 0, Math.PI * 2);
      context.fillStyle = METAL.outline;
      context.fill();
      context.lineWidth = 2.6;
      context.strokeStyle = METAL.outline;
      context.beginPath();
      context.moveTo(108, 31.4);
      context.lineTo(118.4, 32.6);
      context.stroke();
      const hub = new Path2D();
      hub.arc(pivot.x, pivot.y - 2, 7, 0, Math.PI * 2);
      plate(context, hub, METAL.shell);
    },
  }).map((image: Phaser.GameObjects.Image) => image.setOrigin(1 - pivot.x / width, pivot.y / height).setFlipX(true));

  return {
    ring: ringInWorld(x + 4, y - 176, 96),
    update({ time, gust }): void {
      if (kit.isStill()) return;
      // It never comes to rest, and in a gust it rattles.
      const rattle = Math.sin(time * 27) * 0.03 * (0.4 + Math.max(0, gust) * 2);
      for (const image of vane) image.setRotation(-0.05 + Math.sin(time * 2.3) * 0.05 + rattle);
    },
  };
};
