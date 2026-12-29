import type Phaser from 'phaser';
import { between } from '../logic/ease';
import type { Point } from '../logic/lens';

/**
 * A soft line of light behind an engine, drawn along these points. The first one
 * is at the engine, and the light gets weaker toward the last one.
 */
export function drawWake(pen: Phaser.GameObjects.Graphics, points: readonly Point[], strength: number): void {
  pen.clear();
  const last = points.length - 1;
  for (let i = 0; i < last; i++) {
    const along = i / last;
    const light = (1 - along) ** 2 * strength;
    const [from, to] = [points[i], points[i + 1]];
    pen.lineStyle(between(9, 1, along), 0xff8a4a, 0.26 * light);
    pen.lineBetween(from.x, from.y, to.x, to.y);
    pen.lineStyle(between(3, 0.5, along), 0xffe6bd, 0.75 * light);
    pen.lineBetween(from.x, from.y, to.x, to.y);
  }
}
