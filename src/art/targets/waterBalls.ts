import { addTagged } from '../honest';
import { DEPTH, ringInWorld, type DrawTarget } from '../kit';
import { METAL, plate, polygon } from '../props';

const SIZE = { width: 206, height: 150 };
/**
 * All the water of Earth, and what this planet may have: about 200 times as much. A ball
 * that holds 200 times as much is not even six times as wide.
 */
const TIMES = 200;
const EARTH = { x: 34, y: 101, radius: 9 };
const HERE = { x: 134, y: 72, radius: EARTH.radius * TIMES ** (1 / 3) };

/** Two glass balls full of water, on two stands. */
export const drawWaterBalls: DrawTarget = ({ kit, x, y }) => {
  const left = x - SIZE.width / 2;
  const top = y - SIZE.height + 6;
  const floor = SIZE.height - 6;
  const ball = ({ x: across, y: down, radius }: typeof EARTH): Path2D => {
    const path = new Path2D();
    path.arc(across, down, radius, 0, Math.PI * 2);
    return path;
  };
  const stand = ({ x: across, y: down, radius }: typeof EARTH, half: number): Path2D => {
    const neck = down + radius - 2;
    return polygon([
      [across - half * 0.45, neck], [across + half * 0.45, neck], [across + half * 0.3, floor - 9],
      [across + half, floor - 7], [across + half, floor], [across - half, floor], [across - half, floor - 7],
      [across - half * 0.3, floor - 9],
    ]);
  };
  const stands = [stand(EARTH, 17), stand(HERE, 46)];
  const balls = [ball(EARTH), ball(HERE)];
  const outline = new Path2D();
  for (const part of [...stands, ...balls]) outline.addPath(part);
  addTagged(kit, {
    tag: 'theory',
    x: left,
    y: top,
    ...SIZE,
    depth: DEPTH.targets,
    outline,
    draw: (context) => {
      for (const it of stands) plate(context, it, METAL.shade);
      [EARTH, HERE].forEach(({ x: across, y: down, radius }, i) => {
        const water = context.createRadialGradient(across + radius * 0.35, down - radius * 0.4, radius * 0.1, across, down, radius);
        water.addColorStop(0, '#c9fbf2');
        water.addColorStop(0.45, '#58c3d2');
        water.addColorStop(1, '#1f5f9c');
        plate(context, balls[i], water);
        context.save();
        context.clip(balls[i]);
        context.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        context.lineWidth = radius * 0.05 + 0.4;
        for (let ring = 1; ring < 6; ring++) {
          context.beginPath();
          context.ellipse(across - radius * 0.2, down + radius * 0.25, radius * ring * 0.2, radius * ring * 0.13, -0.4, 0, Math.PI * 2);
          context.stroke();
        }
        context.restore();
        context.fillStyle = 'rgba(255, 255, 255, 0.85)';
        context.beginPath();
        context.ellipse(across + radius * 0.42, down - radius * 0.5, radius * 0.2, radius * 0.11, 0.7, 0, Math.PI * 2);
        context.fill();
      });
      // A little house on the small stand: this one is our water at home.
      context.save();
      context.translate(EARTH.x, floor - 3.6);
      context.scale(0.62, 0.62);
      context.fillStyle = '#2f6fa8';
      context.fill(polygon([[-6, 0], [0, -6], [6, 0], [4, 0], [4, 5], [-4, 5], [-4, 0]]));
      context.restore();
    },
  });

  // Small bubbles swim around in the large one.
  const picture = kit.pictures.paint(8, 8, (context) => {
    context.beginPath();
    context.arc(4, 4, 3, 0, Math.PI * 2);
    context.lineWidth = 1.2;
    context.strokeStyle = '#eefdff';
    context.stroke();
  });
  const bubbles = Array.from({ length: 6 }, (_, i) => ({
    image: kit.stage.addPainted(kit.scene.add.image(0, 0, picture), DEPTH.targets + 1),
    phase: i / 6,
  }));
  return {
    ring: ringInWorld(x + 14, y - 74, 90),
    update({ time }): void {
      const isStill = kit.isStill();
      for (const { image, phase } of bubbles) {
        const t = (phase + (isStill ? 0 : time * 0.12)) % 1;
        const reach = HERE.radius * 0.8;
        image
          .setPosition(left + HERE.x + Math.sin(phase * 40 + t * 4) * reach * 0.5, top + HERE.y + reach * (0.85 - 1.6 * t))
          .setAlpha(Math.sin(t * Math.PI));
      }
    },
  };
};
