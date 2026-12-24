import type { Point } from './field';
import { addTagged } from './honest';
import { DEPTH, type ArtKit } from './kit';

/** Colors of everything built by people. They match the explorer's suit. */
export const METAL = {
  outline: '#2b1a2e',
  shell: '#f4e9d8',
  shade: '#c3aeab',
  trim: '#e79a4b',
  dark: '#3a2a44',
  glass: '#2a1c3b',
  lamp: '#8ff5e2',
} as const;

/** Fills a shape and gives it the dark outline that all built things have. */
export function plate(
  context: CanvasRenderingContext2D,
  path: Path2D,
  fill: string | CanvasGradient,
): void {
  context.lineJoin = 'round';
  context.lineCap = 'round';
  context.lineWidth = 3;
  context.strokeStyle = METAL.outline;
  context.stroke(path);
  context.fillStyle = fill;
  context.fill(path);
}

/** A metal rod with a dark outline. */
export function rod(
  context: CanvasRenderingContext2D,
  from: Point,
  to: Point,
  width: number,
  color: string,
): void {
  context.lineCap = 'round';
  for (const [thickness, tone] of [[width + 3, METAL.outline], [width, color]] as const) {
    context.beginPath();
    context.moveTo(from.x, from.y);
    context.lineTo(to.x, to.y);
    context.lineWidth = thickness;
    context.strokeStyle = tone;
    context.stroke();
  }
}

/** A path made of straight lines through some points. */
export function polygon(points: readonly (readonly [number, number])[], isClosed = true): Path2D {
  const path = new Path2D();
  points.forEach(([x, y]) => path.lineTo(x, y));
  if (isClosed) path.closePath();
  return path;
}

/**
 * A small telescope on three legs. It marks the spots from which something in
 * the sky can be scanned. x, y is the ground between its legs.
 */
export function addLookout(kit: ArtKit, x: number, y: number, looksLeft: boolean): void {
  const width = 64;
  const height = 62;
  const tube = polygon([[14, 26], [42, 10], [48, 20], [20, 36]]);
  const lens = polygon([[40, 7], [47, 4], [54, 17], [48, 22]]);
  const legs = [
    [[32, 26], [18, 58]],
    [[32, 26], [33, 60]],
    [[32, 26], [48, 58]],
  ] as const;

  const outline = new Path2D();
  outline.addPath(tube);
  outline.addPath(lens);
  for (const leg of legs) outline.addPath(polygon(leg, false));

  const images = addTagged(kit, {
    tag: 'imagined',
    x: x - width / 2,
    y: y - height + 3,
    width,
    height,
    depth: DEPTH.targets,
    outline,
    draw: (context) => {
      for (const [from, to] of legs) {
        rod(context, { x: from[0], y: from[1] }, { x: to[0], y: to[1] }, 2.4, METAL.shade);
      }
      plate(context, tube, METAL.shell);
      plate(context, lens, METAL.trim);
      context.fillStyle = METAL.shade;
      context.fill(polygon([[16, 31], [45, 15], [48, 20], [20, 36]]));
    },
  });
  for (const image of images) image.setFlipX(looksLeft);
}
