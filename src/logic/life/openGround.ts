import { campOf } from '../../data/camps';
import type { Planet } from '../../data/types';
import type { Terrain } from '../terrain';

/**
 * Small animals and plants need a quiet piece of ground: not too steep, not next to a
 * cliff, dry, and not where something important stands.
 */
export interface OpenGround {
  groundY(x: number): number;
  /** Can something small stand here? */
  isOpen(x: number): boolean;
}

/** Room to keep free, to both sides, in pixels. */
const ROOM = { cliff: 30, ship: 96, target: 58, camp: 100, stone: 34, edge: 60, pool: 26 };
/** Steeper than this, nothing stays where it is. In pixels up for every pixel to the side. */
const STEEPEST = 0.42;

/**
 * @param busy more places to keep free, such as machines
 * @param isWet true for things that live on the ground of a sea, false for everything else
 * @param share below 1 for something tiny that may come closer to important things
 */
export function openGround(
  { id, layout, targets }: Pick<Planet, 'id' | 'layout' | 'targets'>,
  terrain: Terrain,
  busy: readonly number[] = [],
  isWet = false,
  share = 1,
): OpenGround {
  const { cliffs, walls, sea, width } = terrain;
  const isNear = (x: number, places: readonly number[], room: number): boolean => places.some((it) => Math.abs(it - x) < room);
  const camp = campOf(id);
  const groundY = (x: number): number => terrain.groundY(x);
  const isOpen = (x: number): boolean => {
    if (x < ROOM.edge || x > width - ROOM.edge) return false;
    const y = groundY(x);
    const isUnderWater = sea !== undefined && y > sea - 4;
    if (isUnderWater !== isWet) return false;
    // In a sky without ground, only the decks count.
    if (terrain.sky && y > terrain.height - 80) return false;
    if (Math.abs(groundY(x + 14) - groundY(x - 14)) / 28 > STEEPEST) return false;
    if (isNear(x, cliffs.map((cliff) => cliff.x), ROOM.cliff)) return false;
    if (walls.some((wall) => x > wall.x - ROOM.cliff && x < wall.x + wall.width + ROOM.cliff)) return false;
    if (layout.pools.some(({ from, to }) => x > from - ROOM.pool && x < to + ROOM.pool)) return false;
    if (isNear(x, layout.stones.map((stone) => stone.x), ROOM.stone * share)) return false;
    // Nobody has to sit in the grass, and no small animal sits in your tea.
    if (camp && Math.abs(camp.x - x) < ROOM.camp) return false;
    const important = [...targets.map((target) => target.x), ...busy];
    return !isNear(x, [layout.shipX], ROOM.ship * share) && !isNear(x, important, ROOM.target * share);
  };
  return { groundY, isOpen };
}
