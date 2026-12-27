import type Phaser from 'phaser';
import { Figure } from '../adventure/figure';
import { css, rgb } from '../color';
import { createGlow } from '../glow';
import { DEPTH, glowDepth, ringInWorld, type ArtKit, type DrawTarget } from '../kit';

/** Three flowers. They open when somebody comes close. */
const FLOWERS = [
  { x: -74, height: 92, size: 0.78, petal: '#7dc4ff', heart: '#eaf6ff', light: 0x7dc4ff, delay: 0.25 },
  { x: 0, height: 142, size: 1.1, petal: '#ff9ae0', heart: '#fff0fa', light: 0xff9ae0, delay: 0 },
  { x: 76, height: 104, size: 0.86, petal: '#7dffd8', heart: '#f0fffa', light: 0x7dffd8, delay: 0.4 },
] as const;
const PETALS = 9;
const PETAL = { width: 30, height: 64 };
const SPARKS = 9;

interface Flower {
  petals: readonly Figure[];
  heart: Figure;
  glow: Phaser.GameObjects.Image;
  x: number;
  y: number;
  plan: (typeof FLOWERS)[number];
}

/** A garden that nobody needs to water, and that brings its own light. */
export const drawGlowGarden: DrawTarget = ({ kit, x, y }) => {
  const depth = glowDepth(kit, DEPTH.targets);
  const flowers: Flower[] = FLOWERS.map((plan) => {
    addStem(kit, plan.height).place({ x: x + plan.x, y: y + 4 });
    return {
      glow: kit.stage.addPainted(createGlow(kit.scene, plan.light), depth),
      petals: Array.from({ length: PETALS }, () => addPetal(kit, plan.petal, plan.heart, depth + 1)),
      heart: addHeart(kit, plan.heart, plan.petal, depth + 2),
      x: x + plan.x,
      y: y - plan.height,
      plan,
    };
  });
  const sparks = Array.from({ length: SPARKS }, (_, i) =>
    kit.stage.addPainted(createGlow(kit.scene, FLOWERS[i % 3].light), depth + 1),
  );
  let open = 0;
  return {
    ring: ringInWorld(x, y - 100, 100),
    sound: { loop: 'crystals' },
    update({ seconds, time }, closeness): void {
      const isStill = kit.isStill();
      open += (Math.min(1, closeness * 2.2) - open) * (1 - Math.exp(-2.2 * seconds));
      for (const { petals, heart, glow, x: atX, y: atY, plan } of flowers) {
        const own = Math.min(1, Math.max(0, open * 1.4 - plan.delay));
        const bloom = own * own * (3 - 2 * own);
        const sway = isStill ? 0 : Math.sin(time * 0.9 + plan.x) * 0.05;
        petals.forEach((petal, i) => {
          // A closed flower points up. An open one is a wide fan.
          const place = (i / (PETALS - 1)) * 2 - 1;
          petal.place({
            x: atX,
            y: atY,
            turn: place * (0.24 + 1.5 * bloom) + sway,
            scaleX: plan.size * (0.62 + 0.38 * bloom),
            scaleY: plan.size * (1 - Math.abs(place) * 0.22 * (1 - bloom)),
          });
        });
        heart.place({ x: atX, y: atY, scaleX: plan.size, scaleY: plan.size, turn: sway });
        const size = 150 + 190 * bloom;
        glow
          .setPosition(atX, atY - 14)
          .setDisplaySize(size, size)
          .setAlpha(0.26 + 0.26 * bloom + (isStill ? 0 : 0.04 * Math.sin(time * 1.6 + plan.x)));
      }
      sparks.forEach((spark, i) => {
        const t = isStill ? 0.5 : (time * 0.13 + i / SPARKS) % 1;
        const { x: across, height } = FLOWERS[i % 3];
        spark
          .setPosition(x + across + Math.sin(i * 5 + t * 5) * 34, y - height - 10 - t * 96)
          .setDisplaySize(16, 16)
          .setAlpha(open * Math.sin(t * Math.PI) * 0.9);
      });
    },
  };
};

function addStem(kit: ArtKit, height: number): Figure {
  const width = 70;
  const middle = width / 2;
  const stem = new Path2D();
  stem.moveTo(middle - 5, height + 6);
  stem.bezierCurveTo(middle - 11, height * 0.66, middle + 8, height * 0.4, middle - 2, 4);
  stem.lineTo(middle + 3, 4);
  stem.bezierCurveTo(middle + 14, height * 0.42, middle - 3, height * 0.68, middle + 6, height + 6);
  stem.closePath();
  const leaves = new Path2D();
  for (const [side, at] of [[-1, 0.72], [1, 0.52]] as const) {
    leaves.moveTo(middle, height * at + 8);
    leaves.quadraticCurveTo(middle + side * 14, height * at - 18, middle + side * 32, height * at - 14);
    leaves.quadraticCurveTo(middle + side * 22, height * at + 8, middle, height * at + 8);
  }
  const outline = new Path2D();
  outline.addPath(stem);
  outline.addPath(leaves);
  return new Figure(kit, {
    width,
    height: height + 10,
    pivot: { x: middle, y: height + 4 },
    depth: DEPTH.targets,
    outline,
    draw: (context) => {
      context.lineJoin = 'round';
      context.lineWidth = 3;
      context.strokeStyle = '#0b1736';
      context.stroke(outline);
      const green = context.createLinearGradient(0, 0, 0, height);
      green.addColorStop(0, '#56b5b0');
      green.addColorStop(1, '#234e80');
      context.fillStyle = green;
      context.fill(outline);
    },
  });
}

/** One petal. It grows up from its foot. */
function addPetal(kit: ArtKit, color: string, heart: string, depth: number): Figure {
  const { width, height } = PETAL;
  const middle = width / 2;
  const shape = (share: number): Path2D => {
    const half = 12.5 * share;
    const tall = (height - 6) * share;
    const path = new Path2D();
    path.moveTo(middle, height - 2);
    path.bezierCurveTo(middle - half * 1.5, height - tall * 0.5, middle - half, height - tall * 0.95, middle, height - tall);
    path.bezierCurveTo(middle + half, height - tall * 0.95, middle + half * 1.5, height - tall * 0.5, middle, height - 2);
    path.closePath();
    return path;
  };
  return new Figure(kit, {
    width,
    height,
    pivot: { x: middle, y: height - 2 },
    depth,
    outline: shape(1),
    net: shape(0.6),
    draw: (context) => {
      context.lineJoin = 'round';
      context.lineWidth = 2;
      context.strokeStyle = css(rgb('#1a1246'), 0.7);
      context.stroke(shape(1));
      const silk = context.createLinearGradient(0, height, 0, 4);
      silk.addColorStop(0, heart);
      silk.addColorStop(0.35, color);
      silk.addColorStop(1, css(rgb(color), 0.82));
      context.fillStyle = silk;
      context.fill(shape(1));
      context.globalAlpha = 0.45;
      context.fillStyle = heart;
      context.fill(shape(0.6));
    },
  });
}

function addHeart(kit: ArtKit, color: string, edge: string, depth: number): Figure {
  const disc = new Path2D();
  disc.arc(12, 12, 9, 0, Math.PI * 2);
  return new Figure(kit, {
    width: 24,
    height: 24,
    depth,
    outline: disc,
    draw: (context) => {
      context.fillStyle = color;
      context.fill(disc);
      context.lineWidth = 2;
      context.strokeStyle = edge;
      context.stroke(disc);
    },
  });
}
