import Phaser from 'phaser';
import { css, rgb } from '../color';
import { makeCrystal, paintCrystal, traceCrystals, type CrystalLook } from '../crystal';
import { addTagged } from '../honest';
import { DEPTH, ringInWorld, type DrawTarget } from '../kit';
import { Random } from '../random';

const REACH = { left: 40, right: 320 };
const TALLEST = 390;
const GLASS: CrystalLook = {
  deep: '#08060d',
  middle: '#2b2438',
  bright: '#ffe9c9',
  lightFrom: 'right',
};

/** A forest of black volcanic glass that catches the light of the star. */
export const drawGlassSpires: DrawTarget = ({ kit, x, y }) => {
  const { scene, stage, pictures, terrain } = kit;
  const random = new Random('glass spires');
  const area = {
    x: x - REACH.left - 70,
    y: y - TALLEST - 20,
    width: REACH.left + REACH.right + 140,
    height: TALLEST + 50,
  };
  // The tall ones at the back come first, so the small ones stand before them.
  const spires = [1, 0.62, 0.3].flatMap((size) => {
    const row = [];
    for (let at = x - REACH.left; at < x + REACH.right; at += random.between(26, 60) * (0.5 + size)) {
      const middle = 1 - Math.abs((at - x - 130) / 260) * 0.6;
      const height = TALLEST * size * middle * random.between(0.6, 1);
      const foot = { x: at - area.x, y: terrain.groundY(at) - area.y + 6 };
      row.push(makeCrystal(random, foot, height, random.between(0.055, 0.09), 0.16));
    }
    return row;
  });

  addTagged(kit, {
    tag: 'imagined',
    ...area,
    depth: DEPTH.behindLand + 4,
    ...traceCrystals(spires),
    draw: (context) => {
      for (const spire of spires) paintCrystal(context, spire, GLASS);
      // The hot ground is mirrored in the foot of the glass.
      context.globalCompositeOperation = 'source-atop';
      const fire = context.createLinearGradient(0, area.height - 130, 0, area.height - 24);
      fire.addColorStop(0, css(rgb('#ff7a2a'), 0));
      fire.addColorStop(1, css(rgb('#ff7a2a'), 0.42));
      context.fillStyle = fire;
      context.fillRect(0, 0, area.width, area.height);
    },
  });

  const sparkle = pictures.paint(64, 64, (context) => {
    context.translate(32, 32);
    for (const turn of [0, Math.PI / 2]) {
      const ray = context.createLinearGradient(-30, 0, 30, 0);
      ray.addColorStop(0, css(rgb('#fff3d6'), 0));
      ray.addColorStop(0.5, css(rgb('#fff3d6'), 0.95));
      ray.addColorStop(1, css(rgb('#fff3d6'), 0));
      context.save();
      context.rotate(turn);
      context.fillStyle = ray;
      context.beginPath();
      context.ellipse(0, 0, 30, 1.7, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
  });
  const sparkles = spires
    .filter((_, i) => i % 3 === 0)
    .map(({ shoulderRight }) =>
      stage.addPainted(
        scene.add
          .image(area.x + shoulderRight.x, area.y + shoulderRight.y, sparkle)
          .setBlendMode(Phaser.BlendModes.ADD),
        DEPTH.behindLand + 5,
      ),
    );

  return {
    ring: ringInWorld(x + 40, y - 96, 92),
    update({ time }): void {
      sparkles.forEach((image, i) => {
        // Each one flashes for a moment and then rests for a while.
        const beat = Math.sin(time * 0.9 + i * 2.4);
        image.setAlpha(kit.isStill() ? 0.35 : Math.max(0, beat) ** 6);
      });
    },
  };
};
