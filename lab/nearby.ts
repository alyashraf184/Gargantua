import type { Beam, Block, Level } from './level';
import type { Point, Rail } from './rails';

/** What is close enough to matter. The level is cut into slices, so nobody has to look at all of it. */
export interface Nearby {
  blocks: readonly Block[];
  rails: readonly Rail[];
  jellies: readonly Point[];
  moths: readonly Point[];
  beams: readonly Beam[];
  stars: readonly { star: Point; index: number }[];
  /** The lowest thing around here that could still catch you. */
  lowest: number;
}

const SLICE = 256;
/** Things that are this far outside of a slice still belong to it. */
const EDGE = 200;
/** This far away, something could still catch you. */
const FAR = 520;
const NOTHING: Nearby = { blocks: [], rails: [], jellies: [], moths: [], beams: [], stars: [], lowest: 600 };
const slices = new WeakMap<Level, { near: Map<number, Nearby>; far: Map<number, Nearby> }>();

/** @param isFar everything that you could still get to, and not only what you could touch */
export function nearbyOf(level: Level, x: number, isFar = false): Nearby {
  let all = slices.get(level);
  if (!all) slices.set(level, (all = { near: cut(level, EDGE), far: cut(level, FAR + EDGE) }));
  return (isFar ? all.far : all.near).get(Math.floor(x / SLICE)) ?? NOTHING;
}

function cut(level: Level, edge: number): Map<number, Nearby> {
  const all = new Map<number, Nearby>();
  const ends = level.blocks.map(({ x, width }) => x + width);
  const starts = level.blocks.map(({ x }) => x);
  const stars = level.stars.map((star, index) => ({ star, index }));
  for (let slice = Math.floor(Math.min(...starts) / SLICE) - 2; slice <= Math.max(...ends) / SLICE + 2; slice++) {
    const [from, to] = [slice * SLICE - edge, (slice + 1) * SLICE + edge];
    const touches = (left: number, right = left): boolean => right >= from && left <= to;
    const canCatch = (left: number, right = left): boolean => right >= from - FAR && left <= to + FAR;
    all.set(slice, {
      blocks: level.blocks.filter(({ x, width }) => touches(x, x + width)),
      rails: level.rails.filter(({ box }) => touches(box.left, box.right)),
      jellies: level.jellies.filter(({ x }) => touches(x)),
      moths: level.moths.filter(({ x }) => touches(x)),
      beams: level.beams.filter(({ x, width }) => touches(x, x + width)),
      stars: stars.filter(({ star }) => touches(star.x)),
      lowest: Math.max(
        ...level.blocks.filter(({ x, width }) => canCatch(x, x + width)).map(({ y }) => y),
        ...level.rails.filter(({ box }) => canCatch(box.left, box.right)).map(({ box }) => box.bottom),
        ...level.jellies.filter(({ x }) => canCatch(x)).map(({ y }) => y),
      ),
    });
  }
  return all;
}
