import { addTagged } from '../honest';
import { DEPTH, ringInWorld, type DrawTarget } from '../kit';
import { plate } from '../props';
import { Random } from '../random';

const SIZE = { width: 190, height: 124 };
const DROPS = 5;
/** Drops fall for this long, in seconds. */
const FALL = 0.55;

/** Its lumps, one after the other from the left foot over the top to the right foot. */
const LUMPS = [
  [22, 92], [16, 64], [34, 38], [62, 26], [92, 16], [124, 24], [152, 36], [172, 62], [168, 94],
] as const;
/** Wide openings on top, where a sponge lets the water out again. */
const CHIMNEYS = [[62, 40, 11], [98, 30, 13], [134, 41, 10]] as const;

/** A sponge as big as a car, and full to the brim. */
export const drawSponge: DrawTarget = ({ kit, x, y }) => {
  const foot = SIZE.height - 8;
  const body = new Path2D();
  body.moveTo(30, foot);
  LUMPS.forEach(([toX, toY], i) => {
    const [fromX, fromY] = i === 0 ? [30, foot] : LUMPS[i - 1];
    // Every lump bulges away from the middle of the sponge.
    const [middleX, middleY] = [(fromX + toX) / 2, (fromY + toY) / 2];
    const away = Math.hypot(middleX - 95, middleY - 80);
    body.quadraticCurveTo(middleX + ((middleX - 95) / away) * 15, middleY + ((middleY - 80) / away) * 15, toX, toY);
  });
  body.quadraticCurveTo(178, foot - 4, 160, foot);
  body.quadraticCurveTo(95, foot + 6, 30, foot);
  body.closePath();

  const random = new Random('sponge');
  const holes: { x: number; y: number; size: number }[] = [];
  for (let tries = 0; tries < 700 && holes.length < 74; tries++) {
    const hole = { x: random.between(24, 166), y: random.between(50, foot - 8), size: random.between(1.4, 5) };
    if (holes.every((it) => Math.hypot(it.x - hole.x, it.y - hole.y) > it.size + hole.size + 2.4)) holes.push(hole);
  }
  const chimneys = new Path2D();
  for (const [at, up, size] of CHIMNEYS) {
    chimneys.moveTo(at + size, up);
    chimneys.ellipse(at, up, size, size * 0.5, 0, 0, Math.PI * 2);
  }
  const holeShape = new Path2D();
  for (const { x: at, y: up, size } of holes) {
    holeShape.moveTo(at + size, up);
    holeShape.ellipse(at, up, size, size * 0.8, 0, 0, Math.PI * 2);
  }
  const outline = new Path2D();
  for (const part of [body, chimneys]) outline.addPath(part);

  const sponge = addTagged(kit, {
    tag: 'theory',
    x,
    y: y + 4,
    ...SIZE,
    depth: DEPTH.targets,
    outline,
    net: holeShape,
    draw: (context) => {
      const skin = context.createLinearGradient(0, 10, 0, foot);
      skin.addColorStop(0, '#ffd9a0');
      skin.addColorStop(0.45, '#f0a35e');
      skin.addColorStop(1, '#a85a4c');
      plate(context, body, skin);
      context.save();
      context.clip(body);
      // The lower half is soaked, and there it is darker.
      const wet = context.createLinearGradient(0, 56, 0, foot);
      wet.addColorStop(0, 'rgba(38, 122, 158, 0)');
      wet.addColorStop(1, 'rgba(38, 122, 158, 0.6)');
      context.fillStyle = wet;
      context.fillRect(0, 0, SIZE.width, SIZE.height);
      for (const { x: at, y: up, size } of holes) {
        context.beginPath();
        context.ellipse(at, up, size, size * 0.8, 0, 0, Math.PI * 2);
        context.fillStyle = up > 78 ? '#3f4668' : '#8c4a40';
        context.fill();
        if (up < 78 || size < 3) continue;
        // The lowest holes are full of water.
        context.beginPath();
        context.ellipse(at, up + size * 0.3, size * 0.7, size * 0.4, 0, 0, Math.PI * 2);
        context.fillStyle = '#8fe8ee';
        context.fill();
      }
      context.fillStyle = '#6b3440';
      context.fill(chimneys);
      context.lineWidth = 2.6;
      context.strokeStyle = '#ffe9c4';
      context.stroke(chimneys);
      context.restore();
    },
  }).map((image) => image.setOrigin(0.5, foot / SIZE.height));

  const drop = new Path2D();
  drop.moveTo(6, 1);
  drop.quadraticCurveTo(13, 10, 6, 14);
  drop.quadraticCurveTo(-1, 10, 6, 1);
  const drops = Array.from({ length: DROPS }, () =>
    addTagged(kit, {
      tag: 'theory',
      x: 0,
      y: 0,
      width: 12,
      height: 16,
      depth: DEPTH.targets + 1,
      outline: drop,
      draw: (context) => {
        context.fillStyle = '#7fdcea';
        context.fill(drop);
        context.fillStyle = '#ffffff';
        context.fillRect(4, 7, 2, 3);
      },
    }).map((image) => image.setOrigin(0.5)),
  );

  return {
    ring: ringInWorld(x, y - 48, 82),
    update({ time }, closeness): void {
      const isStill = kit.isStill();
      const breath = isStill ? 0 : Math.sin(time * 2.1) * (0.012 + 0.05 * closeness);
      for (const image of sponge) image.setScale(1 + breath * 0.5, 1 - breath);
      drops.forEach((images, i) => {
        // Each drop grows at the side of the sponge, then it falls.
        const t = (time * (0.32 + 0.3 * closeness) + i / DROPS) % 1;
        const since = isStill ? 0 : Math.max(0, t - 0.6) / 0.4;
        const side = i % 2 === 0 ? -1 : 1;
        const top = y - 28 - i * 6;
        const down = Math.min(1, (since * 0.9) / FALL) ** 2 * (y - top);
        for (const image of images) {
          image
            .setPosition(x + side * (79 - i), top + down)
            .setScale(isStill ? 0.8 : Math.min(1, t / 0.6))
            .setVisible(top + down < y - 1);
        }
      });
    },
  };
};
