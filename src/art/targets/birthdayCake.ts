import type Phaser from 'phaser';
import { createGlow } from '../glow';
import { addTagged } from '../honest';
import { DEPTH, ringInWorld, type DrawTarget } from '../kit';
import { METAL, plate } from '../props';
import { Random } from '../random';

const DAYS_PER_YEAR_ON_EARTH = 365.25;
const SIZE = { width: 168, height: 140 };
/** From the lowest tier to the top. The candles are shared by the size of the tiers. */
const TIERS = [
  { half: 66, top: 92, height: 32, color: '#ff9fb0', share: 0.45 },
  { half: 46, top: 64, height: 30, color: '#fff1dc', share: 0.325 },
  { half: 26, top: 38, height: 28, color: '#9adbd2', share: 0.225 },
] as const;
const STAND = { top: 124, height: 7 };
const WAXES = ['#5fb7e8', '#ffd257', '#d493ff', '#ff7f7f', '#7fe0a0'] as const;

/** A cake with one candle for every birthday that you would have here within one year on Earth. */
export const drawBirthdayCake: DrawTarget = ({ kit, x, y }) => {
  const birthdays = Math.round(DAYS_PER_YEAR_ON_EARTH / kit.planet.yearDays.value);
  const left = x - SIZE.width / 2;
  const top = y - SIZE.height + 6;
  const middle = SIZE.width / 2;

  const tiers = TIERS.map(({ half, top: from, height }) => {
    const tier = new Path2D();
    tier.roundRect(middle - half, from, half * 2, height, 7);
    return tier;
  });
  const stand = new Path2D();
  stand.roundRect(middle - 76, STAND.top, 152, STAND.height, 3);
  stand.roundRect(middle - 16, STAND.top + STAND.height, 32, 7, 2);
  const outline = new Path2D();
  for (const part of [...tiers, stand]) outline.addPath(part);

  const counts = TIERS.map(({ share }) => Math.round(share * birthdays));
  counts[0] += birthdays - counts.reduce((sum, count) => sum + count, 0);
  const candles = TIERS.flatMap(({ half, top: from }, tier) =>
    Array.from({ length: counts[tier] }, (_, i) => ({
      x: middle + ((i + 0.5) / counts[tier] - 0.5) * 2 * (half - 4),
      // Every second one stands a little farther back.
      y: from - (i % 2) * 2.5,
      color: WAXES[(i + tier * 2) % WAXES.length],
    })),
  );

  addTagged(kit, {
    tag: 'measured',
    x: left,
    y: top,
    ...SIZE,
    depth: DEPTH.targets,
    outline,
    draw: (context) => {
      plate(context, stand, METAL.shell);
      TIERS.forEach(({ half, top: from, height, color }, i) => {
        plate(context, tiers[i], color);
        context.save();
        context.clip(tiers[i]);
        context.fillStyle = 'rgba(80, 30, 70, 0.16)';
        context.fillRect(middle - half, from, half * 0.5, height);
        // Icing that runs down the sides.
        context.fillStyle = '#ffffff';
        context.beginPath();
        context.moveTo(middle - half, from);
        const drips = Math.round(half / 6);
        for (let drip = 0; drip < drips; drip++) {
          const at = middle - half + ((drip + 1) / drips) * half * 2;
          context.quadraticCurveTo(at - half / drips, from + (drip % 2 === 0 ? 20 : 12), at, from + 5);
        }
        context.lineTo(middle + half, from);
        context.fill();
        context.restore();
      });
      for (const { x: across, y: foot, color } of candles) {
        context.fillStyle = METAL.outline;
        context.fillRect(across - 1.8, foot - 13, 3.6, 13);
        context.fillStyle = color;
        context.fillRect(across - 1, foot - 12, 2, 12);
      }
    },
  });

  // Two groups of flames take turns with flickering.
  const flames = [0, 1].map((group) => {
    const picture = kit.pictures.paint(SIZE.width, SIZE.height, (context) => {
      const random = new Random(`flames ${group}`);
      candles.forEach(({ x: across, y: foot }, i) => {
        if (i % 2 !== group) return;
        const lean = random.between(-0.8, 0.8);
        for (const [size, color] of [[1, '#ff9a3c'], [0.6, '#fff0b0']] as const) {
          context.beginPath();
          context.moveTo(across + lean, foot - 13 - 8 * size);
          context.quadraticCurveTo(across + 3.6 * size, foot - 13, across, foot - 12.4);
          context.quadraticCurveTo(across - 3.6 * size, foot - 13, across + lean, foot - 13 - 8 * size);
          context.fillStyle = color;
          context.fill();
        }
      });
    });
    return kit.stage.addMeasured(kit.scene.add.image(left, top, picture).setOrigin(0), DEPTH.targets + 1);
  });
  const glow: Phaser.GameObjects.Image = kit.stage
    .addPainted(createGlow(kit.scene, 0xffb45c, x, top + 60), DEPTH.targets + 2)
    .setDisplaySize(260, 190);

  return {
    ring: ringInWorld(x, y - 66, 84),
    update({ time }): void {
      const isStill = kit.isStill();
      flames.forEach((flame, i) => {
        const flicker = isStill ? 0 : Math.sin(time * 9 + i * 2.4) * 0.5 + Math.sin(time * 23 + i) * 0.5;
        flame.setAlpha(0.88 + 0.12 * flicker).setY(top + flicker * 0.5);
      });
      glow.setAlpha(isStill ? 0.32 : 0.32 + 0.05 * Math.sin(time * 7) + 0.03 * Math.sin(time * 17));
    },
  };
};
