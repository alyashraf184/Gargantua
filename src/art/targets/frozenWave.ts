import type Phaser from 'phaser';
import { createGlow } from '../glow';
import { addTagged } from '../honest';
import { DEPTH, ringInWorld, type DrawTarget } from '../kit';

const SIZE = { width: 330, height: 232 };
/** Where somebody stands who looks up at it, in the picture. */
const STAND = 196;
const GLINTS = [[96, 42], [150, 24], [214, 40], [252, 74], [70, 110], [40, 170]] as const;

/** A wave that froze right before it broke. It curls over to the right. */
export const drawFrozenWave: DrawTarget = ({ kit, x, y }) => {
  const foot = SIZE.height - 6;
  const wave = new Path2D();
  wave.moveTo(4, foot);
  wave.bezierCurveTo(30, 170, 44, 30, 156, 14);
  wave.bezierCurveTo(222, 6, 282, 40, 290, 92);
  // Drops at the tip of the crest, on their way down.
  wave.lineTo(280, 82);
  wave.lineTo(281, 112);
  wave.lineTo(268, 80);
  wave.lineTo(262, 122);
  wave.lineTo(252, 76);
  wave.lineTo(243, 102);
  wave.lineTo(234, 72);
  // The hollow below it, where you can stand.
  wave.bezierCurveTo(196, 62, 152, 82, 144, 132);
  wave.bezierCurveTo(138, 176, 158, 206, 206, foot);
  wave.closePath();

  const flow = new Path2D();
  for (const [start, up, over, bend] of [
    [30, 178, 158, 34], [54, 188, 164, 54], [82, 196, 172, 76],
  ] as const) {
    flow.moveTo(start, foot - 2);
    flow.bezierCurveTo(start + 24, up, start + 22, bend + 26, over, bend);
    flow.quadraticCurveTo(over + 60, bend - 12, 262 - bend * 0.2, bend + 26);
  }
  addTagged(kit, {
    tag: 'imagined',
    x: x - STAND,
    y: y - foot,
    ...SIZE,
    depth: DEPTH.onLand + 1,
    outline: wave,
    net: flow,
    draw: (context) => {
      context.lineJoin = 'round';
      context.lineCap = 'round';
      const ice = context.createLinearGradient(40, 10, 150, foot);
      ice.addColorStop(0, '#f2fffd');
      ice.addColorStop(0.35, '#9ce6e6');
      ice.addColorStop(0.75, '#3fa9bd');
      ice.addColorStop(1, '#23799a');
      context.lineWidth = 5;
      context.strokeStyle = '#1c6486';
      context.stroke(wave);
      context.fillStyle = ice;
      context.fill(wave);
      context.save();
      context.clip(wave);
      for (const [color, width] of [['rgba(28, 100, 134, 0.35)', 10], ['rgba(255, 255, 255, 0.75)', 3]] as const) {
        context.lineWidth = width;
        context.strokeStyle = color;
        context.stroke(flow);
      }
      context.restore();
      // Foam along the crest, frozen as well.
      context.fillStyle = '#ffffff';
      for (let i = 0; i < 30; i++) {
        const t = i / 29;
        const angle = Math.PI * (1.02 + t * 0.92);
        const [across, up] = [172 + Math.cos(angle) * 118, 100 + Math.sin(angle) * 90];
        context.beginPath();
        context.arc(across, up, 4 + 3.4 * Math.abs(Math.sin(i * 2.3)), 0, Math.PI * 2);
        context.fill();
      }
    },
  });

  const glints: Phaser.GameObjects.Image[] = GLINTS.map(([across, up]) =>
    kit.stage.addPainted(createGlow(kit.scene, 0xffffff, x - STAND + across, y - foot + up), DEPTH.onLand + 2),
  );

  return {
    ring: ringInWorld(x + 6, y - 104, 104),
    update({ time }, closeness): void {
      const isStill = kit.isStill();
      glints.forEach((glint, i) => {
        const shine = isStill ? 0.6 : Math.max(0, Math.sin(time * 1.6 + i * 2.1)) ** 6;
        const size = 26 + 30 * shine * (0.6 + 0.4 * closeness);
        glint.setDisplaySize(size, size).setAlpha(0.2 + 0.7 * shine);
      });
    },
  };
};
