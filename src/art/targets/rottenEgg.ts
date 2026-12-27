import type Phaser from 'phaser';
import { css, rgb } from '../color';
import { addTagged } from '../honest';
import { DEPTH, ringInWorld, type DrawTarget } from '../kit';
import { METAL, plate, polygon } from '../props';

const SIZE = { width: 150, height: 168 };
const CLOUDS = 9;

/** A very big and very old egg. Somebody has put a clothespin next to it, just in case. */
export const drawRottenEgg: DrawTarget = ({ kit, x, y }) => {
  const { width, height } = SIZE;
  const [middle, foot] = [width / 2, height - 6];
  const shell = new Path2D();
  shell.moveTo(middle, foot - 152);
  shell.bezierCurveTo(middle + 34, foot - 152, middle + 52, foot - 98, middle + 48, foot - 66);
  shell.bezierCurveTo(middle + 44, foot - 30, middle - 44, foot - 30, middle - 48, foot - 66);
  shell.bezierCurveTo(middle - 52, foot - 98, middle - 34, foot - 152, middle, foot - 152);
  shell.closePath();
  const crack = polygon([
    [middle - 46, foot - 92], [middle - 30, foot - 104], [middle - 20, foot - 90], [middle - 4, foot - 108],
    [middle + 8, foot - 92], [middle + 24, foot - 106], [middle + 34, foot - 92], [middle + 47, foot - 98],
  ], false);
  const cup = new Path2D();
  cup.moveTo(middle - 52, foot - 64);
  cup.bezierCurveTo(middle - 48, foot - 26, middle - 18, foot - 26, middle - 14, foot - 18);
  cup.lineTo(middle - 30, foot);
  cup.lineTo(middle + 30, foot);
  cup.lineTo(middle + 14, foot - 18);
  cup.bezierCurveTo(middle + 18, foot - 26, middle + 48, foot - 26, middle + 52, foot - 64);
  cup.quadraticCurveTo(middle, foot - 48, middle - 52, foot - 64);
  cup.closePath();
  const pin = polygon([[middle + 44, foot], [middle + 48, foot - 26], [middle + 53, foot - 30], [middle + 58, foot - 26], [middle + 62, foot], [middle + 55, foot], [middle + 53, foot - 14], [middle + 51, foot]]);
  const outline = new Path2D();
  for (const part of [shell, crack, cup, pin]) outline.addPath(part);
  addTagged(kit, {
    tag: 'measured',
    x: x - middle,
    y: y - foot,
    ...SIZE,
    depth: DEPTH.targets,
    outline,
    draw: (context) => {
      const old = context.createRadialGradient(middle - 16, foot - 116, 8, middle, foot - 90, 80);
      for (const [at, color] of [[0, '#f8f4d2'], [0.55, '#d8d08c'], [1, '#93a05a']] as const) old.addColorStop(at, color);
      plate(context, shell, old);
      context.save();
      context.clip(shell);
      // Spots that nobody wants to know more about.
      context.fillStyle = 'rgba(92, 122, 58, 0.55)';
      for (const [at, down, size] of [[-26, 122, 7], [18, 132, 5], [28, 118, 9], [-10, 78, 8], [-34, 74, 5], [24, 74, 6], [4, 120, 4]] as const) {
        context.beginPath();
        context.ellipse(middle + at, foot - down, size, size * 0.8, 0.3, 0, Math.PI * 2);
        context.fill();
      }
      context.restore();
      context.lineJoin = 'round';
      context.lineCap = 'round';
      for (const [thickness, color] of [[7, METAL.outline], [2.6, '#c6f06a']] as const) {
        context.lineWidth = thickness;
        context.strokeStyle = color;
        context.stroke(crack);
      }
      plate(context, cup, METAL.trim);
      context.save();
      context.clip(cup);
      context.fillStyle = METAL.shell;
      for (let i = -2; i <= 2; i++) context.fillRect(middle + i * 22 - 4, foot - 70, 8, 44);
      context.restore();
      plate(context, pin, '#d9a868');
    },
  });

  const cloud = kit.pictures.paint(64, 64, (context) => {
    const soft = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [at, solid] of [[0, 0.7], [0.55, 0.36], [1, 0]] as const) soft.addColorStop(at, css(rgb('#b9e05a'), solid));
    context.fillStyle = soft;
    context.fillRect(0, 0, 64, 64);
  });
  const clouds = Array.from({ length: CLOUDS }, (_, i) => ({
    image: kit.stage.addPainted(kit.scene.add.image(0, 0, cloud), DEPTH.targets + 1) as Phaser.GameObjects.Image,
    start: i / CLOUDS,
    side: i % 3 - 1,
  }));
  return {
    ring: ringInWorld(x, y - 82, 92),
    update({ time }, closeness): void {
      const isStill = kit.isStill();
      for (const { image, start, side } of clouds) {
        const t = ((isStill ? 0.2 : time * 0.16) + start) % 1;
        const size = 22 + 54 * t;
        image
          .setPosition(x + side * 20 + Math.sin(t * 7 + start * 20) * 13 * t, y - 98 - 104 * t)
          .setDisplaySize(size, size)
          .setAlpha(Math.min(1, t * 5) * (1 - t) * (0.55 + 0.35 * closeness));
      }
    },
  };
};
