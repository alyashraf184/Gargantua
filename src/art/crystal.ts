import { css, mixColors, rgb } from './color';
import type { Point } from './field';
import type { Random } from './random';

/** A pointed column with flat sides, such as a crystal or a shard of glass. */
export interface Crystal {
  footLeft: Point;
  footRight: Point;
  shoulderLeft: Point;
  shoulderRight: Point;
  tip: Point;
  /** Where the front edge meets the foot and the shoulders. */
  edgeFoot: Point;
  edgeTop: Point;
}

export interface CrystalLook {
  deep: string;
  middle: string;
  bright: string;
  /** The side that faces the star. */
  lightFrom: 'left' | 'right';
}

/**
 * @param foot the middle of its foot
 * @param slimness half its width, as a share of the height
 */
export function makeCrystal(
  random: Random,
  foot: Point,
  height: number,
  slimness: number,
  mostLean: number,
): Crystal {
  const half = Math.max(3.5, height * slimness);
  const lean = random.between(-mostLean, mostLean);
  const at = (across: number, up: number): Point => ({
    x: foot.x + across * Math.cos(lean) + up * Math.sin(lean),
    y: foot.y + across * Math.sin(lean) - up * Math.cos(lean),
  });
  return {
    footLeft: at(-half, 0),
    footRight: at(half, 0),
    shoulderLeft: at(-half * 0.94, height * random.between(0.68, 0.78)),
    shoulderRight: at(half * 0.9, height * random.between(0.74, 0.86)),
    tip: at(half * random.between(-0.3, 0.4), height),
    edgeFoot: at(half * 0.2, 0),
    edgeTop: at(half * 0.12, height * 0.72),
  };
}

/** All outlines and all inner edges, for dashes and wireframes. */
export function traceCrystals(crystals: readonly Crystal[]): { outline: Path2D; net: Path2D } {
  const outline = new Path2D();
  const net = new Path2D();
  for (const crystal of crystals) {
    const { edgeFoot, edgeTop, tip, shoulderLeft, shoulderRight } = crystal;
    outline.addPath(pathThrough(edgeOf(crystal), true));
    net.addPath(pathThrough([edgeFoot, edgeTop, tip], false));
    net.addPath(pathThrough([shoulderLeft, edgeTop, shoulderRight], false));
  }
  return { outline, net };
}

export function paintCrystal(
  context: CanvasRenderingContext2D,
  crystal: Crystal,
  look: CrystalLook,
): void {
  const { footLeft, footRight, shoulderLeft, shoulderRight, tip, edgeFoot, edgeTop } = crystal;
  const deep = rgb(look.deep);
  const middle = rgb(look.middle);
  const bright = rgb(look.bright);
  const isLeft = look.lightFrom === 'left';
  const facet = (points: readonly Point[], brightness: number): void => {
    const fill = context.createLinearGradient(edgeFoot.x, edgeFoot.y, tip.x, tip.y);
    fill.addColorStop(0, css(mixColors(deep, middle, brightness * 0.2)));
    fill.addColorStop(0.55, css(mixColors(deep, middle, 0.35 + brightness * 0.6)));
    fill.addColorStop(1, css(mixColors(middle, bright, brightness)));
    context.fillStyle = fill;
    context.fill(pathThrough(points, true));
  };
  facet([footLeft, shoulderLeft, edgeTop, edgeFoot], isLeft ? 1 : 0.25);
  facet([edgeFoot, edgeTop, shoulderRight, footRight], isLeft ? 0.25 : 1);
  facet([shoulderLeft, tip, edgeTop], isLeft ? 0.8 : 0.45);
  facet([edgeTop, tip, shoulderRight], isLeft ? 0.45 : 0.8);

  context.lineJoin = 'round';
  context.lineWidth = 1;
  context.strokeStyle = css(bright, 0.75);
  context.stroke(pathThrough([edgeFoot, edgeTop, tip], false));
  const litEdge = isLeft ? [footLeft, shoulderLeft, tip] : [footRight, shoulderRight, tip];
  context.stroke(pathThrough(litEdge, false));
}

function edgeOf({ footLeft, shoulderLeft, tip, shoulderRight, footRight }: Crystal): Point[] {
  return [footLeft, shoulderLeft, tip, shoulderRight, footRight];
}

function pathThrough(points: readonly Point[], isClosed: boolean): Path2D {
  const path = new Path2D();
  points.forEach(({ x, y }) => path.lineTo(x, y));
  if (isClosed) path.closePath();
  return path;
}
