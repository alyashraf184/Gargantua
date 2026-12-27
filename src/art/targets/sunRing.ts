import type Phaser from 'phaser';
import { systemOf } from '../../data/planets';
import { createGlow } from '../glow';
import { addTagged } from '../honest';
import { DEPTH, ringInWorld, type DrawTarget } from '../kit';
import { METAL, plate, polygon, rod } from '../props';

const SIZE = { width: 128, height: 172 };
const RING = { x: 64, y: 58, radius: 52 };

/**
 * A round frame on a stand, with a small golden ball in the middle. The ball is
 * our Sun as it looks from Earth, and the ring is this star as it looks from here.
 */
export const drawSunRing: DrawTarget = ({ kit, x, y }) => {
  const { starRadiusSuns } = systemOf(kit.planet);
  const timesAsWide = starRadiusSuns.value / kit.planet.orbitAu.value;
  const ball = RING.radius / timesAsWide;
  const left = x - SIZE.width / 2;
  const top = y - SIZE.height + 5;
  const foot = SIZE.height - 6;

  const ring = new Path2D();
  ring.arc(RING.x, RING.y, RING.radius, 0, Math.PI * 2);
  const sun = new Path2D();
  sun.arc(RING.x, RING.y, ball, 0, Math.PI * 2);
  const base = new Path2D();
  base.roundRect(RING.x - 30, foot - 9, 60, 12, 5);
  const wires = polygon([[RING.x, RING.y - RING.radius], [RING.x, RING.y + RING.radius]], false);
  wires.addPath(polygon([[RING.x - RING.radius, RING.y], [RING.x + RING.radius, RING.y]], false));
  const outline = new Path2D();
  for (const part of [ring, sun, base]) outline.addPath(part);
  addTagged(kit, {
    tag: 'measured',
    x: left,
    y: top,
    ...SIZE,
    depth: DEPTH.targets,
    outline,
    draw: (context) => {
      rod(context, { x: RING.x, y: RING.y + RING.radius + 4 }, { x: RING.x, y: foot - 8 }, 6, METAL.shade);
      plate(context, base, METAL.shell);
      context.lineWidth = 1.4;
      context.strokeStyle = METAL.shade;
      context.stroke(wires);
      for (const [width, color] of [[11, METAL.outline], [7, '#e2643c'], [2.5, '#ffb27a']] as const) {
        context.lineWidth = width;
        context.strokeStyle = color;
        context.stroke(ring);
      }
      context.lineWidth = 2.5;
      context.strokeStyle = METAL.outline;
      context.stroke(sun);
      context.fillStyle = '#ffe27a';
      context.fill(sun);
    },
  });
  const shine: Phaser.GameObjects.Image = kit.stage
    .addMeasured(createGlow(kit.scene, 0xffd76a, left + RING.x, top + RING.y), DEPTH.targets + 1)
    .setDisplaySize(ball * 9, ball * 9);

  return {
    ring: ringInWorld(x, top + RING.y, RING.radius + 12),
    update({ time }, closeness): void {
      const breath = kit.isStill() ? 0 : Math.sin(time * 2.4) * 0.12;
      shine.setAlpha(0.35 + closeness * (0.45 + breath));
    },
  };
};
