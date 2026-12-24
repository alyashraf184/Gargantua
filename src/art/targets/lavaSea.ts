import Phaser from 'phaser';
import { MOVE } from '../../config/tuning';
import { relativeGravity } from '../../logic/gravity';
import { Agate } from '../agate';
import { css, rgb } from '../color';
import { fieldInside, type Point } from '../field';
import { addTagged } from '../honest';
import { DEPTH, ringInWorld, type DrawTarget } from '../kit';
import { Random } from '../random';

/** A long, flat lake seen from the side. Its front half hides behind the path. */
const HALF = { width: 640, height: 86 };
const OFFSET = 300;
const GLINTS = 22;
const DROPS = 14;

/** The sea of melted rock behind the stepping stones. */
export const drawLavaSea: DrawTarget = ({ kit, x, y }) => {
  const { scene, stage, pictures, planet } = kit;
  const random = new Random('lava sea');
  const middle = { x: x + OFFSET, y: y - 8 };
  const area = {
    x: middle.x - HALF.width - 8,
    y: middle.y - HALF.height - 8,
    width: (HALF.width + 8) * 2,
    height: (HALF.height + 8) * 2,
  };
  const shore: Point[] = Array.from({ length: 72 }, (_, i) => {
    const angle = (i / 72) * Math.PI * 2;
    const wobble = random.between(0.965, 1);
    return {
      x: middle.x + Math.cos(angle) * HALF.width * wobble,
      y: middle.y + Math.sin(angle) * HALF.height * wobble,
    };
  });
  const outline = new Path2D();
  for (const point of shore) outline.lineTo(point.x - area.x, point.y - area.y);
  outline.closePath();

  const melt = new Agate({
    seed: 'lava sea',
    layers: ['#8a2410', '#e2551a', '#ff9a30', '#ffd35e', '#ff7d22', '#c43c12', '#ffb03c'],
    thickness: [3, 13],
    seam: '#fff0b0',
    seamGlow: 1,
    crust: '#5a1c12',
    crustDepth: 0,
    rim: 0,
    crumble: 0,
    deep: '#ffc04a',
    deepAt: 240,
    waves: { height: 22, width: 150 },
    light: { color: '#ffffff', x: 0, y: -1, strength: 0 },
  }).cut(fieldInside(shore, area));
  addTagged(kit, {
    tag: 'theory',
    ...area,
    depth: DEPTH.behindLand - 6,
    outline,
    draw: (context) => melt(context, area),
  });

  const soft = (color: string, strength: number): string =>
    pictures.paint(128, 128, (context) => {
      const light = context.createRadialGradient(64, 64, 0, 64, 64, 64);
      light.addColorStop(0, css(rgb(color), strength));
      light.addColorStop(1, css(rgb(color), 0));
      context.fillStyle = light;
      context.fillRect(0, 0, 128, 128);
    });
  const glowing = (picture: string, depth: number): Phaser.GameObjects.Image =>
    stage.addPainted(scene.add.image(middle.x, middle.y, picture).setBlendMode(Phaser.BlendModes.ADD), depth);

  const halo = glowing(soft('#ff5a1c', 0.55), DEPTH.behindLand - 5).setDisplaySize(HALF.width * 2.5, 560);
  const spark = soft('#fff2b8', 1);
  /** Long patches of light that drift over the surface. */
  const glints = Array.from({ length: GLINTS }, () => {
    const up = random.between(0.08, 0.92);
    return {
      image: glowing(spark, DEPTH.behindLand - 5),
      up,
      from: random.between(-1, 1),
      pace: random.between(0.006, 0.02) * random.pick([-1, 1]),
      phase: random.between(0, Phaser.Math.TAU),
      // Things farther away look flatter.
      size: { x: random.between(50, 170) * (1.2 - up * 0.6), y: 9 - up * 5 },
    };
  });
  const gravity =
    relativeGravity(planet.massEarths.value, planet.radiusEarths.value) * MOVE.gravityAtOneG;
  /** Drops that hop out of the melt and fall back fast, because all is heavy here. */
  const drops = Array.from({ length: DROPS }, () => ({
    image: glowing(spark, DEPTH.behindLand - 4).setDisplaySize(11, 11),
    x: middle.x + random.between(-0.7, 0.7) * HALF.width,
    up: random.between(0.1, 0.7),
    every: random.between(2.2, 5.5),
    phase: random.between(0, 5),
    speed: random.between(210, 370),
    drift: random.between(-40, 40),
  }));

  return {
    ring: ringInWorld(x + 152, y - 58, 66),
    sound: { loop: 'lava' },
    update({ time }): void {
      const now = kit.isStill() ? 0 : time;
      halo.setAlpha(0.62 + 0.08 * Math.sin(now * 0.9) + 0.04 * Math.sin(now * 2.3));
      for (const { image, up, from, pace, phase, size } of glints) {
        const across = Phaser.Math.Wrap(from + pace * now, -1, 1);
        // The lake is narrow at its far shore.
        const reach = HALF.width * Math.sqrt(1 - up * up);
        image.setPosition(middle.x + across * reach, middle.y - up * HALF.height);
        image.setDisplaySize(size.x, size.y);
        image.setAlpha((0.35 + 0.35 * Math.sin(now * 1.1 + phase)) * (1 - Math.abs(across) ** 3));
      }
      for (const { image, x: from, up, every, phase, speed, drift } of drops) {
        const age = (now + phase) % every;
        const height = speed * age - (gravity * age * age) / 2;
        image.setVisible(!kit.isStill() && height > 0);
        image.setPosition(from + drift * age, middle.y - up * HALF.height - height);
      }
    },
  };
};
