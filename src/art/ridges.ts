import { VIEW } from '../config/tuning';
import { Agate, type AgateLook } from './agate';
import { fieldBelow, type Area, type Outline } from './field';
import { HONEST } from './honest';
import { DEPTH, type ArtKit } from './kit';
import { Noise } from './noise';
import { WireLand } from './wireLand';

/** A row of hills in the distance. Farther rows move less when you walk. */
export interface RidgeLook {
  /** 0 never moves, 1 moves together with the ground. */
  closeness: number;
  /** Where its middle height sits on the screen while you stand on level ground. */
  line: number;
  /** How far the tops reach above and below that line. */
  height: number;
  /** Average distance between two hills. */
  hillWidth: number;
  /** 0 for round hills, 1 for flat-topped ones with steps. */
  steps: number;
  /** For clouds instead of hills: how high the round heaps on top of them are. */
  billows?: number;
  stone: AgateLook;
  /** Its net in Reality View. Distant rows should be fainter. */
  wire: { strength: number; spacing: number };
  /** For hills on the ground of an ocean: how far down the view is while you stand there too. */
  seenFrom?: number;
}

/** One row of hills, for something that wants to stand on it. */
export interface RidgeSpot {
  /** Where its edge is, for an object that scrolls along with it. */
  groundY(x: number): number;
  scroll: { x: number; y: number };
  depth: number;
  width: number;
}

/** All rows of hills that were painted for a planet, from far to near. */
const PAINTED = new WeakMap<ArtKit, RidgeSpot[]>();

export const ridgesOf = (kit: ArtKit): readonly RidgeSpot[] => PAINTED.get(kit) ?? [];

/** Where the surface of the water is on the screen while you stand next to it. */
const SEA_LINE = 500;

/** Adds one row of distant hills, both painted and as a wireframe. */
export function addRidge(kit: ArtKit, look: RidgeLook, order: number): void {
  const { terrain, stage, pictures } = kit;
  const outline = makeOutline(look);
  const { seenFrom } = look;
  // Hills under water have to stay below its surface. So they follow the view more closely.
  const moveY = seenFrom === undefined ? look.closeness * 0.5 : 0.45 + look.closeness * 0.6;
  // The view on level ground is scrolled down by about this much.
  const usualScroll = seenFrom ?? (terrain.sea === undefined ? terrain.height - VIEW.height : terrain.sea - SEA_LINE);
  const top = look.line - look.height - 20;
  const area: Area = {
    x: -8,
    y: top,
    width: Math.ceil((VIEW.width + (terrain.width - VIEW.width) * look.closeness + 16) / 4) * 4,
    height: Math.ceil((VIEW.height - top + 40) / 4) * 4,
  };
  const stone = new Agate(look.stone).cut(fieldBelow(outline, area));
  const net = new WireLand(outline, area, {
    seed: look.stone.seed,
    background: HONEST.background,
    color: HONEST.net,
    spacing: look.wire.spacing,
    strength: look.wire.strength * 0.6,
    edge: { color: HONEST.net, width: 1.2, strength: look.wire.strength, glow: 6 },
  });

  const topOf = (from: number, to: number): number => highest(outline, from, to) - 12;
  const painted = pictures.tiles(area, topOf, stone);
  const honest = pictures.tiles(area, topOf, (context, tile) => net.paint(context, tile));
  const depth = (seenFrom === undefined ? DEPTH.far : DEPTH.water + 1) + order;
  for (const image of painted) stage.addPainted(image, depth);
  for (const image of honest) stage.addHonest(image, depth);
  for (const image of [...painted, ...honest]) {
    image.setScrollFactor(look.closeness, moveY);
    image.y += usualScroll * moveY;
  }
  const spot: RidgeSpot = {
    groundY: (x) => outline.groundY(x) + usualScroll * moveY,
    scroll: { x: look.closeness, y: moveY },
    depth,
    width: area.width,
  };
  PAINTED.set(kit, [...ridgesOf(kit), spot]);
}

function makeOutline({ stone, line, height, hillWidth, steps, billows = 0 }: RidgeLook): Outline {
  const noise = new Noise(`${stone.seed} hills`);
  const groundY = (x: number): number => {
    const hill = noise.layered(x / hillWidth, 0.5, 4);
    const stepCount = 5;
    const stepped = (Math.floor(hill * stepCount) + smoothCorner(hill * stepCount)) / stepCount;
    // Turning the lower half of a wave around makes round heaps with sharp gaps, like in a cloud.
    const heaps = billows && Math.abs(noise.at(x / 88, 7.3)) + 0.4 * Math.abs(noise.at(x / 33, 3.1));
    return line - (hill + (stepped - hill) * steps) * height - heaps * billows;
  };
  return { groundY, cliffs: [] };
}

/** Turns a slope into a flat part followed by a steep part. */
function smoothCorner(value: number): number {
  const t = value - Math.floor(value);
  return t < 0.72 ? t * 0.12 : 0.0864 + ((t - 0.72) / 0.28) ** 1.5 * 0.9136;
}

/** The highest point of the land between two x positions. */
export function highest(outline: Outline, from: number, to: number): number {
  let best = Infinity;
  for (let x = from; x <= to; x += 4) best = Math.min(best, outline.groundY(x));
  return best;
}
