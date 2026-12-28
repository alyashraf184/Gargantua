import { DEPTH, type ArtKit } from '../kit';
import { Figure } from './figure';
import type { CreatureLook } from './looks';

/** A heap of loose ground with cracks on top. Something moves below it. */
export function addMound(kit: ArtKit, look: CreatureLook, width: number): Figure {
  const height = width * 0.36;
  const heap = new Path2D();
  heap.moveTo(2, height);
  heap.bezierCurveTo(width * 0.22, height, width * 0.24, 5, width * 0.5, 4);
  heap.bezierCurveTo(width * 0.78, 5, width * 0.8, height, width - 2, height);
  heap.closePath();
  const cracks = new Path2D();
  for (const [x, y] of [[0.36, 0.43], [0.5, 0.3], [0.63, 0.43]] as const) {
    cracks.moveTo(width * x, height * y);
    cracks.lineTo(width * (x - 0.06), height * (y + 0.23));
    cracks.lineTo(width * (x + 0.01), height * (y + 0.46));
  }
  return new Figure(kit, {
    width,
    height,
    pivot: { x: width / 2, y: height },
    depth: DEPTH.onLand + 1,
    outline: heap,
    net: cracks,
    draw: (context) => {
      const fill = context.createLinearGradient(0, 0, 0, height);
      fill.addColorStop(0, look.shell[3] ?? look.shine);
      fill.addColorStop(0.55, look.shell[1] ?? look.shine);
      fill.addColorStop(1, look.shell[2] ?? look.outline);
      context.fillStyle = fill;
      context.fill(heap);
      context.lineJoin = 'round';
      context.lineWidth = 2;
      context.strokeStyle = look.outline;
      context.stroke(cracks);
    },
  });
}
