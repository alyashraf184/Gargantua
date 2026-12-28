import type { Block } from '../../data/types';
import type { Agate } from '../agate';
import type { Point } from '../field';
import { DEPTH, type ArtKit } from '../kit';
import { addStone } from '../land';
import { Random } from '../random';

/** Ice that swims on the water, and rocks that lie below it. */
export function addBlocks(kit: ArtKit, stones: { ice: Agate; rock: Agate }): void {
  const { sea = 0, blocks } = kit.terrain;
  const random = new Random(`${kit.planet.id} blocks`);
  for (const block of blocks) {
    const isIce = block.y <= sea;
    addStone(kit, isIce ? stones.ice : stones.rock, blockShape(block, random, isIce ? 9 : 5), DEPTH.land);
  }
}

/**
 * Flat on top, because you stand there. The sides and the bottom are a little uneven,
 * but never so much that you would bump into something you cannot see.
 *
 * @param bumps how far the bottom hangs down in places
 */
export function blockShape({ x, y, width, height }: Block, random: Random, bumps: number): Point[] {
  const points: Point[] = [{ x: x - 2, y }, { x: x + width + 2, y }];
  const sides = Math.max(1, Math.round(height / 40));
  for (let i = 1; i < sides; i++) points.push({ x: x + width + random.between(-4, 4), y: y + (height * i) / sides });
  const steps = Math.max(3, Math.round(width / 38));
  for (let i = steps; i >= 0; i--) {
    const isCorner = i === 0 || i === steps;
    // Wide, soft hollows with a small tip between two of them.
    const hang = isCorner ? -10 : i % 2 === 0 ? random.between(0, bumps) : random.between(-6, 0);
    points.push({ x: x + (width * i) / steps + (isCorner ? 0 : random.between(-8, 8)), y: y + height + hang });
  }
  for (let i = sides - 1; i > 0; i--) points.push({ x: x + random.between(-4, 4), y: y + (height * i) / sides });
  return points;
}
