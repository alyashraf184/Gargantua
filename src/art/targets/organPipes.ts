import { css, rgb } from '../color';
import type Phaser from 'phaser';
import { addTagged } from '../honest';
import { DEPTH, ringInWorld, type DrawTarget } from '../kit';

const SIZE = { width: 214, height: 236 };
/** From left to right: where a pipe stands, how wide it is, and how high it is. */
const PIPES = [
  [-78, 23, 84], [-52, 25, 128], [-24, 28, 176], [7, 31, 214], [38, 28, 160], [65, 24, 112], [88, 20, 74],
] as const;
const STEAM = 3;

/** Stone pipes of all sizes. Hot gas blows through them, and every one has its own note. */
export const drawOrganPipes: DrawTarget = ({ kit, x, y }) => {
  const { width, height } = SIZE;
  const middle = width / 2;
  const foot = height - 6;
  const pipes = PIPES.map(([across, thick, high]) => {
    const half = thick / 2;
    const at = middle + across;
    const body = new Path2D();
    body.moveTo(at - half * 1.12, foot);
    body.quadraticCurveTo(at - half * 0.86, foot - high * 0.5, at - half, foot - high);
    body.ellipse(at, foot - high, half, 5.5, 0, Math.PI, 0);
    body.quadraticCurveTo(at + half * 0.86, foot - high * 0.5, at + half * 1.12, foot);
    body.closePath();
    // The slit near the foot, like in a real organ pipe.
    const slit = new Path2D();
    slit.ellipse(at, foot - 24, half * 0.52, 5, 0, 0, Math.PI * 2);
    const mouth = new Path2D();
    mouth.ellipse(at, foot - high, half - 3.5, 3.6, 0, 0, Math.PI * 2);
    return { at, half, high, body, slit, mouth };
  });
  const outline = new Path2D();
  const net = new Path2D();
  for (const { at, half, high, body, slit, mouth } of pipes) {
    outline.addPath(body);
    net.addPath(slit);
    net.addPath(mouth);
    for (let up = 44; up < high - 8; up += 24) {
      net.moveTo(at - half * 0.94, foot - up);
      net.quadraticCurveTo(at, foot - up + 6, at + half * 0.94, foot - up);
    }
  }
  addTagged(kit, {
    tag: 'imagined',
    x: x - middle,
    y: y - foot,
    ...SIZE,
    depth: DEPTH.targets,
    outline,
    net,
    draw: (context) => {
      const colors = ['#e0b45a', '#a5603c', '#f0d48a', '#7a5a66', '#c9804a', '#ffe9ae', '#8a4a3c'];
      context.lineJoin = 'round';
      pipes.forEach(({ at, half, high, body, slit, mouth }, i) => {
        context.lineWidth = 5;
        context.strokeStyle = '#2c1c30';
        context.stroke(body);
        context.save();
        context.clip(body);
        // Bands that hang through a little, like in the stones around it.
        for (let up = -12, band = i; up < high + 14; band++) {
          const thick = 9 + ((band * 7) % 11);
          context.fillStyle = colors[band % colors.length] ?? '#e0b45a';
          context.beginPath();
          context.moveTo(at - half * 1.4, foot - up);
          context.quadraticCurveTo(at, foot - up + 9, at + half * 1.4, foot - up);
          context.lineTo(at + half * 1.4, foot - up - thick - 1);
          context.quadraticCurveTo(at, foot - up - thick + 8, at - half * 1.4, foot - up - thick - 1);
          context.fill();
          up += thick;
        }
        const round = context.createLinearGradient(at - half, 0, at + half, 0);
        for (const [stop, color] of [
          [0, 'rgba(30, 12, 34, 0.55)'], [0.45, 'rgba(30, 12, 34, 0)'], [0.75, 'rgba(255, 232, 190, 0.4)'], [1, 'rgba(255, 232, 190, 0.05)'],
        ] as const) round.addColorStop(stop, color);
        context.fillStyle = round;
        context.fillRect(at - half * 1.3, foot - high - 8, half * 2.6, high + 10);
        context.restore();
        context.fillStyle = '#24122a';
        context.fill(slit);
        context.fill(mouth);
      });
    },
  });

  const cloud = kit.pictures.paint(48, 48, (context) => {
    const soft = context.createRadialGradient(24, 24, 0, 24, 24, 24);
    for (const [at, solid] of [[0, 0.75], [0.5, 0.3], [1, 0]] as const) soft.addColorStop(at, css(rgb('#fff0dc'), solid));
    context.fillStyle = soft;
    context.fillRect(0, 0, 48, 48);
  });
  const steam = PIPES.flatMap(([across, , high], pipe) =>
    Array.from({ length: STEAM }, (_, i) => ({
      image: kit.stage.addPainted(kit.scene.add.image(0, 0, cloud), DEPTH.targets + 1) as Phaser.GameObjects.Image,
      pipe,
      x: x + across,
      y: y - high - 4,
      start: i / STEAM,
    })),
  );
  return {
    ring: ringInWorld(x, y - 104, 112),
    update({ time }, closeness): void {
      const isStill = kit.isStill();
      for (const { image, pipe, x: from, y: top, start } of steam) {
        // One pipe after the other gets louder, as if somebody played a slow tune.
        const loud = isStill ? 0.6 : 0.25 + 0.75 * Math.max(0, Math.sin(time * 1.5 - pipe * 1.9)) ** 2;
        const t = ((isStill ? 0.3 : time * 0.5) + start + pipe * 0.13) % 1;
        const size = 14 + 34 * t;
        image
          .setPosition(from + Math.sin(t * 5 + pipe) * 5, top - (30 + 44 * loud) * t)
          .setDisplaySize(size, size)
          .setAlpha(Math.min(1, t * 6) * (1 - t) * loud * (0.55 + 0.35 * closeness));
      }
    },
  };
};
