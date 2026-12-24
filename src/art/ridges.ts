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
  stone: AgateLook;
  /** Its net in Reality View. Distant rows should be fainter. */
  wire: { strength: number; spacing: number };
}

/** Adds one row of distant hills, both painted and as a wireframe. */
export function addRidge(kit: ArtKit, look: RidgeLook, order: number): void {
  const { terrain, stage, pictures } = kit;
  const outline = makeOutline(look);
  const moveY = look.closeness * 0.5;
  // The view on level ground is scrolled down by about this much.
  const usualScroll = terrain.height - VIEW.height;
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
  for (const image of painted) stage.addPainted(image, DEPTH.far + order);
  for (const image of honest) stage.addHonest(image, DEPTH.far + order);
  for (const image of [...painted, ...honest]) {
    image.setScrollFactor(look.closeness, moveY);
    image.y += usualScroll * moveY;
  }
}

function makeOutline({ stone, line, height, hillWidth, steps }: RidgeLook): Outline {
  const noise = new Noise(`${stone.seed} hills`);
  const groundY = (x: number): number => {
    const hill = noise.layered(x / hillWidth, 0.5, 4);
    const stepCount = 5;
    const stepped = (Math.floor(hill * stepCount) + smoothCorner(hill * stepCount)) / stepCount;
    return line - (hill + (stepped - hill) * steps) * height;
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
