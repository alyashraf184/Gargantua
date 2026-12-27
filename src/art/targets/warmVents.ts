import { css, rgb } from '../color';
import { createGlow } from '../glow';
import { addTagged } from '../honest';
import { DEPTH, glowDepth, ringInWorld, type DrawTarget } from '../kit';
import { METAL, polygon } from '../props';
import { Random } from '../random';

const SIZE = { width: 190, height: 152 };
/** The openings of the chimneys. */
const MOUTHS = [{ x: 50, y: 66 }, { x: 98, y: 26 }, { x: 144, y: 82 }] as const;
const PUFFS = 7;

/** Three stone chimneys on the ground of the ocean. Warm, dark water comes out of them. */
export const drawWarmVents: DrawTarget = ({ kit, x, y }) => {
  const left = x - SIZE.width / 2;
  const top = y - SIZE.height + 10;
  const floor = SIZE.height - 2;
  const random = new Random('warm vents');
  const chimneys = MOUTHS.map(({ x: across, y: mouth }) => {
    const [leftSide, rightSide]: [number, number][][] = [[], []];
    const steps = Math.round((floor - mouth) / 15);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const half = 9 + t ** 1.6 * 24;
      leftSide.push([across - half - random.between(0, 4), mouth + (floor - mouth) * t]);
      rightSide.push([across + half + random.between(0, 4), mouth + (floor - mouth) * t]);
    }
    return polygon([...leftSide, ...rightSide.reverse()]);
  });
  const cracks = new Path2D();
  for (const { x: across, y: mouth } of MOUTHS) {
    cracks.moveTo(across - 2, mouth + 3);
    for (let at = mouth + 14; at < floor - 8; at += 13) cracks.lineTo(across + random.between(-7, 7), at);
  }
  const outline = new Path2D();
  for (const chimney of chimneys) outline.addPath(chimney);
  addTagged(kit, {
    tag: 'theory',
    x: left,
    y: top,
    ...SIZE,
    depth: DEPTH.targets,
    outline,
    draw: (context) => {
      context.lineJoin = 'round';
      for (const chimney of chimneys) {
        context.lineWidth = 3;
        context.strokeStyle = METAL.outline;
        context.stroke(chimney);
        const stone = context.createLinearGradient(0, 20, 0, floor);
        stone.addColorStop(0, '#b9684a');
        stone.addColorStop(0.35, '#6c4a68');
        stone.addColorStop(1, '#3f3f70');
        context.fillStyle = stone;
        context.fill(chimney);
        context.save();
        context.clip(chimney);
        context.lineWidth = 2;
        context.strokeStyle = 'rgba(244, 196, 170, 0.28)';
        for (let at = 30; at < floor; at += 11) {
          context.beginPath();
          context.moveTo(0, at);
          context.bezierCurveTo(60, at + 9, 120, at - 8, SIZE.width, at + 3);
          context.stroke();
        }
        context.restore();
      }
      for (const { x: across, y: mouth } of MOUTHS) {
        context.beginPath();
        context.ellipse(across, mouth + 1, 10, 3.6, 0, 0, Math.PI * 2);
        context.fillStyle = '#ffd08a';
        context.fill();
      }
    },
  });
  // Light from inside shines through the cracks, also in the dark.
  const embers = kit.pictures.paint(SIZE.width, SIZE.height, (context) => {
    context.lineCap = 'round';
    for (const [width, color] of [[7, 'rgba(255, 110, 40, 0.3)'], [2.4, '#ffb45c']] as const) {
      context.lineWidth = width;
      context.strokeStyle = color;
      context.stroke(cracks);
    }
  });
  const depth = glowDepth(kit, DEPTH.targets + 1);
  const light = kit.stage.addPainted(kit.scene.add.image(left, top, embers).setOrigin(0), depth);
  const glows = MOUTHS.map(({ x: across, y: mouth }) =>
    kit.stage.addPainted(createGlow(kit.scene, 0xff8a3c, left + across, top + mouth + 18).setDisplaySize(190, 170), depth),
  );
  const cloud = kit.pictures.paintSoft(48, 48, (context) => {
    const puff = context.createRadialGradient(24, 24, 0, 24, 24, 24);
    for (const [at, solid] of [[0, 0.75], [0.5, 0.36], [1, 0]] as const) puff.addColorStop(at, css(rgb('#e9b9a2'), solid));
    context.fillStyle = puff;
    context.fillRect(0, 0, 48, 48);
  });
  const puffs = MOUTHS.flatMap((mouth, chimney) =>
    Array.from({ length: PUFFS }, (_, i) => ({
      image: kit.stage.addPainted(kit.scene.add.image(0, 0, cloud), depth),
      mouth,
      phase: i / PUFFS + chimney * 0.31,
    })),
  );
  return {
    ring: ringInWorld(x + 2, y - 72, 92),
    sound: { loop: 'geyser', strength: () => 0.5 },
    update({ time }): void {
      const isStill = kit.isStill();
      const breath = isStill ? 0 : Math.sin(time * 1.4);
      light.setAlpha(0.85 + 0.15 * breath);
      for (const glow of glows) glow.setAlpha(0.42 + 0.08 * breath);
      for (const { image, mouth, phase } of puffs) {
        const t = (phase + (isStill ? 0 : time * 0.16)) % 1;
        const size = 20 + 62 * t;
        image
          .setPosition(left + mouth.x + Math.sin(phase * 9 + t * 5) * 12 * t + t * 14, top + mouth.y - 128 * t)
          .setDisplaySize(size, size)
          .setAlpha(0.42 * Math.sin(Math.min(1, t * 1.3 + 0.12) * Math.PI) ** 0.8);
      }
    },
  };
};
