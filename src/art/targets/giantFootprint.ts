import type Phaser from 'phaser';
import { createGlow } from '../glow';
import { addTagged } from '../honest';
import { DEPTH, ringInWorld, type DrawTarget } from '../kit';
import { METAL, plate, polygon, rod } from '../props';

const SIZE = { width: 216, height: 86 };
/** The ground is this far down in the picture. The footprint lies in front of the path. */
const GROUND = 44;

/** Three long toes and a heel, pressed deep into the dust, with a little flag on each side. */
export const drawGiantFootprint: DrawTarget = ({ kit, x, y }) => {
  const left = x - SIZE.width / 2;
  const top = y - GROUND;
  const middle = SIZE.width / 2;
  const heel = { x: middle - 34, y: GROUND + 20 };

  const print = new Path2D();
  print.ellipse(heel.x, heel.y, 30, 13, 0, 0, Math.PI * 2);
  for (const [turn, reach] of [[-0.3, 74], [0, 88], [0.3, 74]] as const) {
    const toe = new Path2D();
    toe.ellipse(reach * 0.58, 0, reach * 0.5, 7, 0, 0, Math.PI * 2);
    // Seen almost from the side, so everything is very flat.
    print.addPath(toe, new DOMMatrix().translate(heel.x, heel.y).scale(1, 0.62).rotate((turn * 180) / Math.PI).translate(8, 0));
  }
  const flags = [34, SIZE.width - 26].map((at) => polygon([[at, 4], [at + 20, 10], [at, 17]]));
  const poles = [34, SIZE.width - 26].map((at) => polygon([[at, 3], [at, GROUND + 5]], false));
  const outline = new Path2D();
  for (const part of [print, ...flags, ...poles]) outline.addPath(part);
  addTagged(kit, {
    tag: 'imagined',
    x: left,
    y: top,
    ...SIZE,
    depth: DEPTH.onLand + 1,
    outline,
    draw: (context) => {
      // Dust that was pushed up around it catches the light.
      context.lineWidth = 9;
      context.lineJoin = 'round';
      context.strokeStyle = 'rgba(255, 238, 214, 0.6)';
      context.stroke(print);
      const hollow = context.createLinearGradient(0, heel.y - 16, 0, heel.y + 16);
      hollow.addColorStop(0, '#1d0c14');
      hollow.addColorStop(1, '#6b3430');
      context.fillStyle = hollow;
      context.fill(print);
      flags.forEach((flag, i) => {
        const at = i === 0 ? 34 : SIZE.width - 26;
        rod(context, { x: at, y: 4 }, { x: at, y: GROUND + 4 }, 2.6, METAL.shade);
        plate(context, flag, METAL.trim);
      });
    },
  });
  const glow: Phaser.GameObjects.Image = kit.stage
    .addPainted(createGlow(kit.scene, 0xffb27a, x, top + heel.y), DEPTH.onLand + 2)
    .setDisplaySize(260, 70);

  return {
    ring: ringInWorld(x, y - 4, 82),
    update({ time }, closeness): void {
      const breath = kit.isStill() ? 0 : Math.sin(time * 1.7) * 0.08;
      glow.setAlpha(closeness * (0.35 + breath));
    },
  };
};
