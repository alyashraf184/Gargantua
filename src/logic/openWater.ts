import type { Stretch } from '../data/types';
import type { Terrain } from './terrain';

/** Fine enough to find every edge. */
const STEP = 2;

/** The stretch from the first to the last drop of water. */
export function waterFrom(terrain: Terrain): Stretch | undefined {
  const all = stretches(terrain, () => false);
  return all.length > 0 ? { from: all[0].from, to: all[all.length - 1].to } : undefined;
}

/** All holes in the ice: here you can see the water from above, and jump into it. */
export function openWater(terrain: Terrain): Stretch[] {
  const { sea = 0, blocks } = terrain;
  return stretches(terrain, (x) =>
    blocks.some((it) => x > it.x && x < it.x + it.width && it.y <= sea && it.y + it.height > sea),
  );
}

function stretches(terrain: Terrain, isCovered: (x: number) => boolean): Stretch[] {
  const { sea, width } = terrain;
  if (sea === undefined) return [];
  const found: Stretch[] = [];
  let from: number | undefined;
  for (let x = 0; x <= width; x += STEP) {
    // Exactly on a cliff, only one of its sides counts. One step in the middle is safe.
    const isWater = x < width && terrain.groundY(x + STEP / 2) > sea && !isCovered(x + STEP / 2);
    if (isWater) from ??= x;
    if (isWater || from === undefined) continue;
    found.push({ from, to: x });
    from = undefined;
  }
  return found;
}
