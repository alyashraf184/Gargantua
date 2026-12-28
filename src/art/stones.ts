import type { Agate } from './agate';
import type { Point } from './field';
import type { ArtKit } from './kit';
import { addStone } from './land';
import type { Random } from './random';

/** A rounded rock that sits on the ground. x, y is the middle of its foot. */
export function boulder(random: Random, x: number, y: number, width: number, height: number): Point[] {
  const points: Point[] = [];
  const corners = 13;
  for (let i = 0; i <= corners; i++) {
    const angle = Math.PI * (1 + i / corners);
    const size = random.between(0.84, 1.08);
    points.push({
      x: x + Math.cos(angle) * (width / 2) * size,
      y: y + Math.sin(angle) * height * size,
    });
  }
  // Part of the foot is hidden in the ground.
  const foot = Math.min(12, height * 0.25);
  points.push({ x: x + width * 0.4, y: y + foot }, { x: x - width * 0.4, y: y + foot });
  return points;
}

/** A tall stone, narrower at the top, that may lean to one side. */
export function standingStone(
  random: Random,
  x: number,
  y: number,
  width: number,
  height: number,
  lean: number,
): Point[] {
  const left: Point[] = [];
  const right: Point[] = [];
  const steps = Math.max(4, Math.round(height / 34));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const middle = x + lean * t ** 1.4;
    const half = (width / 2) * (1 - 0.45 * t ** 2.2);
    const level = y + 14 - (height + 14) * t;
    left.push({ x: middle - half * random.between(0.86, 1.1), y: level });
    right.push({ x: middle + half * random.between(0.86, 1.1), y: level });
  }
  const top = left[steps];
  const peak = { x: (top.x + right[steps].x) / 2 + lean * 0.05, y: top.y - width * 0.16 };
  return [...left, peak, ...right.reverse()];
}

/** A stone that floats in space, narrow at both ends. x, y is its lowest point. */
export function floatingStone(
  random: Random,
  x: number,
  y: number,
  width: number,
  height: number,
  lean: number,
): Point[] {
  const left: Point[] = [];
  const right: Point[] = [];
  const steps = Math.max(6, Math.round(height / 28));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const middle = x + lean * t;
    const half = (width / 2) * (0.2 + 0.8 * Math.sin(Math.PI * (0.05 + 0.9 * t)) ** 0.8);
    const level = y - width * 0.2 - (height - width * 0.4) * t;
    left.push({ x: middle - half * random.between(0.86, 1.1), y: level });
    right.push({ x: middle + half * random.between(0.86, 1.1), y: level });
  }
  return [{ x, y }, ...left, { x: x + lean, y: y - height }, ...right.reverse()];
}

/** A column that holds something up. Wider at both ends. */
export function pillar(random: Random, x: number, top: number, bottom: number, width: number): Point[] {
  const left: Point[] = [];
  const right: Point[] = [];
  const steps = Math.max(3, Math.round((bottom - top) / 24));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const half = (width / 2) * (0.7 + 0.5 * Math.abs(t * 2 - 1) ** 2);
    const level = top + (bottom - top) * t;
    left.push({ x: x - half * random.between(0.86, 1.12), y: level });
    right.push({ x: x + half * random.between(0.86, 1.12), y: level });
  }
  return [...left, ...right.reverse()];
}

/** Drops small rocks on flat ground, away from the ship, scan targets and lava. */
export function scatterStones(
  kit: ArtKit,
  stone: Agate,
  random: Random,
  look: { count: number; width: readonly [number, number]; depth: number },
): void {
  const { terrain, planet } = kit;
  const busy = [
    { x: planet.layout.shipX, room: 150 },
    ...planet.targets.map((target) => ({ x: target.x, room: 80 })),
    ...planet.layout.pools.map(({ from, to }) => ({ x: (from + to) / 2, room: (to - from) / 2 })),
  ];
  for (let i = 0; i < look.count; i++) {
    const width = look.width[0] + (look.width[1] - look.width[0]) * random.next() ** 2;
    const x = random.between(120, terrain.width - 120);
    if (busy.some((spot) => Math.abs(spot.x - x) < spot.room + width / 2)) continue;
    const ends = [terrain.groundY(x - width * 0.6), terrain.groundY(x + width * 0.6)];
    if (Math.abs(ends[0] - ends[1]) > 9) continue;
    const y = Math.max(...ends);
    addStone(kit, stone, boulder(random, x, y, width, width * random.between(0.35, 0.65)), look.depth);
  }
}
