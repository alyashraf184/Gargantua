import { DETAIL, type Pen } from '../paintTexture';
import { fade } from './colors';
import { NOZZLE_Y, PICTURES, traceBell, traceBody, tracePod } from './shape';

/** From cool to hot: [heat, red, green, blue, how solid]. Teal at the edge, like a gas stove. */
const HEAT = [
  [0, 40, 150, 170, 0],
  [0.14, 70, 196, 190, 0.34],
  [0.36, 255, 150, 84, 0.82],
  [0.66, 255, 214, 150, 0.96],
  [1, 255, 250, 234, 1],
] as const;

/** A soft flame that points down. Each dot is computed, so it has no hard edges. */
export function paintFlame(pen: Pen): void {
  const { width, height } = pen.canvas;
  const { originX, originY } = PICTURES.flame;
  const length = PICTURES.flame.height - originY - 4;
  const image = pen.createImageData(width, height);
  for (let row = 0; row < height; row++) {
    const along = (row / DETAIL - originY) / length;
    if (along <= -0.05 || along >= 1) continue;
    const t = Math.max(0, along);
    const halfWidth = 10.5 * (1 - t) ** 0.62 * (0.74 + 1.05 * Math.sqrt(t));
    const start = Math.min(1, (along + 0.05) / 0.07);
    for (let column = 0; column < width; column++) {
      const across = (column / DETAIL - originX) / halfWidth;
      const heat = Math.exp(-2.5 * across ** 2) * (1 - t) ** 0.7 * start;
      const [red, green, blue, solid] = heatColor(heat);
      image.data.set([red, green, blue, solid * 255], (row * width + column) * 4);
    }
  }
  pen.putImageData(image, 0, 0);
}

function heatColor(heat: number): [number, number, number, number] {
  const above = Math.max(1, HEAT.findIndex(([at]) => at >= heat));
  const [from, ...cool] = HEAT[above - 1] ?? HEAT[0];
  const [to, ...hot] = HEAT[above] ?? HEAT[4];
  const mix = Math.min(1, Math.max(0, (heat - from) / (to - from)));
  const blend = (a: number, b: number): number => a + (b - a) * mix;
  return [blend(cool[0], hot[0]), blend(cool[1], hot[1]), blend(cool[2], hot[2]), blend(cool[3], hot[3])];
}

/** A thin bright edge on the right side, where the star shines on the hull. */
export function paintRim(pen: Pen): void {
  const edges: [() => void, number][] = [
    [() => tracePod(pen, 1), 3.4],
    [() => traceBody(pen), 5.5],
  ];
  pen.strokeStyle = '#ffffff';
  for (const [trace, width] of edges) {
    pen.save();
    trace();
    pen.clip();
    // The clip keeps only the inner half of this line, so it hugs the edge.
    pen.lineWidth = width;
    trace();
    pen.stroke();
    pen.restore();
  }
  pen.globalCompositeOperation = 'destination-in';
  pen.fillStyle = fade(pen.createLinearGradient(6, 8, 46, -6), [
    [0, 'rgba(0, 0, 0, 0)'], [0.55, 'rgba(0, 0, 0, 0.35)'], [1, 'rgba(0, 0, 0, 1)'],
  ]);
  pen.fillRect(-60, -70, 120, 130);
}

/** Flame light that falls on the underside of the ship. */
export function paintUnderlight(pen: Pen): void {
  pen.beginPath();
  for (const trace of [() => traceBody(pen), () => traceBell(pen)]) {
    pen.save();
    trace();
    pen.clip();
    pen.fillStyle = fade(pen.createRadialGradient(0, NOZZLE_Y + 4, 2, 0, NOZZLE_Y + 4, 44), [
      [0, 'rgba(255, 190, 120, 0.95)'], [0.45, 'rgba(255, 150, 90, 0.4)'], [1, 'rgba(255, 130, 80, 0)'],
    ]);
    pen.fillRect(-50, -10, 100, 70);
    pen.restore();
  }
}
