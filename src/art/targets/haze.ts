import { VIEW } from '../../config/tuning';
import { css, rgb } from '../color';
import { addTagged } from '../honest';
import { DEPTH, type DrawTarget } from '../kit';
import { Noise } from '../noise';
import { addLookout } from '../props';

/** Wider than the screen, so the veils can drift without showing their ends. */
const ROOM = 90;
const HEIGHT = 330;
const TOP = 128;

/** Long veils, from the highest to the lowest. All numbers are pixels. */
const VEILS = [
  { y: 62, thickness: 30, from: 120, to: 1010, waves: 210, opacity: 0.3, pace: 0.05 },
  { y: 142, thickness: 44, from: 330, to: 1420, waves: 260, opacity: 0.34, pace: -0.038 },
  { y: 226, thickness: 38, from: 40, to: 900, waves: 230, opacity: 0.32, pace: 0.045 },
  { y: 284, thickness: 26, from: 640, to: 1380, waves: 190, opacity: 0.28, pace: -0.06 },
] as const;

/** Thin gas in the sky, which may or may not really be there. */
export const drawHaze: DrawTarget = ({ kit, x, y }) => {
  addLookout(kit, x - 34, y, true);
  const width = VIEW.width + ROOM * 2;
  const veils = VEILS.map((veil, i) => {
    const outline = veilShape(veil, i);
    const images = addTagged(kit, {
      tag: 'theory',
      x: 0,
      y: 0,
      width,
      height: HEIGHT,
      depth: DEPTH.skyObjects + 1 + i * 0.1,
      outline,
      draw: (context) => {
        const mist = context.createLinearGradient(0, veil.y - veil.thickness, 0, veil.y + veil.thickness);
        mist.addColorStop(0, css(rgb('#fff6e0'), veil.opacity * 1.7));
        mist.addColorStop(0.5, css(rgb('#f3cfa6'), veil.opacity));
        mist.addColorStop(1, css(rgb('#c98a68'), veil.opacity * 0.5));
        context.fillStyle = mist;
        context.fill(outline);
        context.lineWidth = 1.4;
        context.strokeStyle = css(rgb('#fff8e8'), 0.5);
        context.stroke(outline);
      },
    });
    for (const image of images) image.setScrollFactor(0);
    return { images, pace: veil.pace, phase: i * 1.9 };
  });

  return {
    ring: () => ({ x: 352, y: TOP + 142, radius: 76 }),
    update({ time }): void {
      const now = kit.isStill() ? 0 : time;
      for (const { images, pace, phase } of veils) {
        const drift = Math.sin(now * pace + phase) * ROOM * 0.9;
        const rise = Math.sin(now * pace * 2.3 + phase) * 6;
        for (const image of images) image.setPosition(drift - ROOM, TOP + rise);
      }
    },
  };
};

/** A long shape with wavy edges that gets thinner toward both ends. */
function veilShape({ y, thickness, from, to, waves }: (typeof VEILS)[number], seed: number): Path2D {
  const noise = new Noise(`veil ${seed}`);
  const path = new Path2D();
  const steps = 60;
  const edge = (t: number, side: -1 | 1): void => {
    const x = from + (to - from) * t;
    const taper = Math.sin(t * Math.PI) ** 0.55;
    const center = y + noise.at(x / waves, 0.5) * 34;
    const half = thickness * taper * (0.62 + 0.5 * noise.at(x / (waves * 0.45), side * 3));
    path.lineTo(x, center + side * Math.max(0.5, half));
  };
  for (let i = 0; i <= steps; i++) edge(i / steps, -1);
  for (let i = steps; i >= 0; i--) edge(i / steps, 1);
  path.closePath();
  return path;
}
