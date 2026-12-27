import type Phaser from 'phaser';
import { createGlow } from '../glow';
import { addTagged } from '../honest';
import { DEPTH, ringInWorld, type DrawTarget } from '../kit';
import { METAL, plate, rod } from '../props';
import { Random } from '../random';

const FRAME = { width: 180, height: 212 };
/** How long every tube is, and its color. */
const TUBES = [
  [62, '#8fe6d2'], [84, '#ffd27a'], [104, '#8fd0ff'], [92, '#ff9db0'], [72, '#c9b8ff'],
] as const;
const TUBE = { width: 26, string: 26 };
const SPARKS = 9;

/** Tubes of colored glass that hang from an arch. The wind plays a song on them, and never the same one twice. */
export const drawGlassChime: DrawTarget = ({ kit, x, y }) => {
  const { width, height } = FRAME;
  const [middle, foot] = [width / 2, height - 6];
  const arch = new Path2D();
  arch.moveTo(middle - 74, foot);
  arch.bezierCurveTo(middle - 78, 40, middle - 50, 14, middle, 14);
  arch.bezierCurveTo(middle + 50, 14, middle + 78, 40, middle + 74, foot);
  const outline = new Path2D();
  outline.addPath(arch);
  const feet = [-74, 74].map((at) => {
    const plateau = new Path2D();
    plateau.roundRect(middle + at - 14, foot - 8, 28, 9, 3);
    outline.addPath(plateau);
    return plateau;
  });
  addTagged(kit, {
    tag: 'theory',
    x: x - middle,
    y: y - foot,
    ...FRAME,
    depth: DEPTH.targets,
    outline,
    draw: (context) => {
      context.lineCap = 'round';
      for (const [thickness, color] of [[11, METAL.outline], [7.5, METAL.trim]] as const) {
        context.lineWidth = thickness;
        context.strokeStyle = color;
        context.stroke(arch);
      }
      for (const plateau of feet) plate(context, plateau, METAL.shade);
      rod(context, { x: middle - 58, y: 46 }, { x: middle + 58, y: 46 }, 4, METAL.shell);
    },
  });

  const top = y - foot + 46;
  const tubes = TUBES.map(([long, color], i) => {
    const size = { width: TUBE.width, height: TUBE.string + long + 8 };
    const glass = new Path2D();
    glass.roundRect(5, TUBE.string, TUBE.width - 10, long, 8);
    const string = new Path2D();
    string.moveTo(TUBE.width / 2, 0);
    string.lineTo(TUBE.width / 2, TUBE.string);
    const shape = new Path2D();
    shape.addPath(string);
    shape.addPath(glass);
    const images = addTagged(kit, {
      tag: 'theory',
      x: x + (i - 2) * 24,
      y: top,
      ...size,
      depth: DEPTH.targets + 1,
      outline: shape,
      draw: (context) => {
        context.lineWidth = 2;
        context.strokeStyle = METAL.outline;
        context.stroke(string);
        plate(context, glass, color);
        // Light runs down on one side of the tube.
        context.lineCap = 'round';
        context.lineWidth = 3;
        context.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        context.beginPath();
        context.moveTo(10.5, TUBE.string + 9);
        context.lineTo(10.5, TUBE.string + long * 0.62);
        context.stroke();
      },
    }).map((image: Phaser.GameObjects.Image) => image.setOrigin(0.5, 0));
    return { images, long, phase: i * 1.9 };
  });

  const random = new Random('chime sparks');
  const sparks = Array.from({ length: SPARKS }, (_, i) => ({
    image: kit.stage.addPainted(createGlow(kit.scene, 0xf4fcff), DEPTH.targets + 2),
    tube: i % TUBES.length,
    at: random.between(0.1, 0.95),
    start: i / SPARKS,
  }));
  return {
    ring: ringInWorld(x, y - 100, 104),
    sound: { loop: 'crystals' },
    update({ time, gust }, closeness): void {
      const isStill = kit.isStill();
      const swing = (phase: number): number =>
        isStill ? 0 : -(0.06 + 0.16 * Math.max(0, gust)) + Math.sin(time * 2.1 + phase) * 0.07 + Math.sin(time * 5.3 + phase * 2) * 0.03;
      for (const { images, phase } of tubes) for (const image of images) image.setRotation(swing(phase));
      for (const { image, tube, at, start } of sparks) {
        const { long, phase } = tubes[tube];
        const turn = swing(phase);
        const down = TUBE.string + long * at;
        const shine = isStill ? 0.5 : Math.max(0, Math.sin((time * 0.7 + start) * Math.PI * 2)) ** 6;
        image
          .setPosition(x + (tube - 2) * 24 - Math.sin(turn) * down, top + Math.cos(turn) * down)
          .setDisplaySize(30, 30)
          .setAlpha(shine * (0.45 + 0.5 * closeness));
      }
    },
  };
};
