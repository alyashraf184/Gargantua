import type Phaser from 'phaser';
import { createGlow } from '../glow';
import { addTagged } from '../honest';
import { DEPTH, ringInWorld, type DrawTarget } from '../kit';
import { METAL, plate } from '../props';
import { Random } from '../random';

const NEST = { width: 200, height: 84 };
/** The ropes stick out of the nest on both sides, up to here from its middle. */
const ROPES_REACH = 90;
const BABY = { width: 52, height: 58 };
/** Where the little ones float, seen from the middle of the nest, and how large they are. */
const BABIES = [
  { across: -42, up: 70, size: 0.86, color: '#ffb45a' },
  { across: 4, up: 88, size: 1.12, color: '#ffd98a' },
  { across: 46, up: 66, size: 0.78, color: '#ff9a6a' },
] as const;

/** A nest of ropes with three small lanterns. They are not allowed to fly out on their own yet. */
export const drawSkyLanterns: DrawTarget = ({ kit, x, y }) => {
  const { width, height } = NEST;
  const [middle, foot] = [width / 2, height - 5];
  const bowl = new Path2D();
  bowl.moveTo(middle - 80, foot - 48);
  bowl.bezierCurveTo(middle - 72, foot - 4, middle - 40, foot, middle, foot);
  bowl.bezierCurveTo(middle + 40, foot, middle + 72, foot - 4, middle + 80, foot - 48);
  bowl.quadraticCurveTo(middle, foot - 26, middle - 80, foot - 48);
  bowl.closePath();
  const random = new Random('nest in the sky');
  // Ropes and twigs, woven over each other.
  const ropes = Array.from({ length: 26 }, (_, i) => {
    const long = random.between(34, 74);
    const from = random.between(-ROPES_REACH, ROPES_REACH - long);
    const to = from + long;
    const high = random.between(4, 40);
    const rope = new Path2D();
    rope.moveTo(middle + from, foot - high);
    rope.quadraticCurveTo(middle + (from + to) / 2, foot - high + random.between(4, 18), middle + to, foot - high + random.between(-10, 10));
    return { rope, color: ['#e0b45a', '#a5603c', '#f0d48a', '#c9804a'][i % 4] ?? '#e0b45a' };
  });
  const net = new Path2D();
  ropes.slice(0, 12).forEach(({ rope }) => net.addPath(rope));
  addTagged(kit, {
    tag: 'imagined',
    x: x - middle,
    y: y - foot,
    ...NEST,
    // In front of the little ones, because they sit in it.
    depth: DEPTH.targets + 3,
    outline: bowl,
    net,
    draw: (context) => {
      plate(context, bowl, '#7a4a3c');
      context.lineCap = 'round';
      for (const { rope, color } of ropes) {
        for (const [thickness, tone] of [[6, METAL.outline], [3.4, color]] as const) {
          context.lineWidth = thickness;
          context.strokeStyle = tone;
          context.stroke(rope);
        }
      }
    },
  });

  const babies = BABIES.map((baby, i) => ({ ...baby, i, eyes: addBaby(kit, baby.color, false), closed: addBaby(kit, baby.color, true) }));
  const lights = BABIES.map(() => kit.stage.addPainted(createGlow(kit.scene, 0xffc86a), DEPTH.targets + 1));
  return {
    ring: ringInWorld(x, y - 66, 96),
    update({ time }, closeness): void {
      const isStill = kit.isStill();
      for (const { across, up, size, i, eyes, closed } of babies) {
        const bob = isStill ? 0 : Math.sin(time * 1.5 + i * 2.1) * 6;
        const spot = { x: x + across, y: y - up + bob - closeness * 6 };
        const turn = isStill ? 0 : Math.sin(time * 1.1 + i) * 0.1;
        const isAsleep = !isStill && Math.sin(time * 0.9 + i * 2.4) > 0.975;
        for (const [images, isShown] of [[eyes, !isAsleep], [closed, isAsleep]] as const) {
          for (const image of images) image.setVisible(isShown).setPosition(spot.x, spot.y).setScale(size).setRotation(turn);
        }
        const breath = isStill ? 0.5 : 0.5 + 0.5 * Math.sin(time * 2 + i * 1.7);
        lights[i]?.setPosition(spot.x, spot.y).setDisplaySize(150 * size, 150 * size).setAlpha(0.35 + 0.25 * breath + 0.2 * closeness);
      }
    },
  };
};

/** A small lantern with a face. */
function addBaby(kit: Parameters<DrawTarget>[0]['kit'], color: string, isAsleep: boolean): Phaser.GameObjects.Image[] {
  const { width, height } = BABY;
  const middle = width / 2;
  const body = new Path2D();
  body.ellipse(middle, 28, 20, 18, 0, 0, Math.PI * 2);
  const cap = new Path2D();
  cap.roundRect(middle - 9, 6, 18, 6, 3);
  const arms = new Path2D();
  for (const at of [-10, 0, 10]) {
    arms.moveTo(middle + at, 45);
    arms.quadraticCurveTo(middle + at + 4, 50, middle + at - 1, 55);
  }
  const outline = new Path2D();
  for (const part of [body, cap, arms]) outline.addPath(part);
  return addTagged(kit, {
    tag: 'imagined',
    x: 0,
    y: 0,
    width,
    height,
    depth: DEPTH.targets + 2,
    outline,
    draw: (context) => {
      context.lineCap = 'round';
      for (const [thickness, tone] of [[5, METAL.outline], [2.4, color]] as const) {
        context.lineWidth = thickness;
        context.strokeStyle = tone;
        context.stroke(arms);
      }
      const glow = context.createRadialGradient(middle, 28, 2, middle, 28, 20);
      for (const [at, tone] of [[0, '#fffbe6'], [0.6, color], [1, '#c4633c']] as const) glow.addColorStop(at, tone);
      plate(context, body, glow);
      plate(context, cap, METAL.trim);
      context.fillStyle = METAL.outline;
      context.strokeStyle = METAL.outline;
      context.lineWidth = 2;
      for (const side of [-1, 1]) {
        context.beginPath();
        if (isAsleep) context.arc(middle + side * 7, 26, 3, 0.1 * Math.PI, 0.9 * Math.PI);
        else context.arc(middle + side * 7, 27, 2.6, 0, Math.PI * 2);
        if (isAsleep) context.stroke();
        else context.fill();
      }
      context.beginPath();
      context.arc(middle, 31, 3.4, 0.15 * Math.PI, 0.85 * Math.PI);
      context.stroke();
    },
  }).map((image) => image.setOrigin(0.5));
}
