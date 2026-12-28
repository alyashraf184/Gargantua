import { REALITY } from '../config/tuning';
import type { Tag } from '../data/types';
import { css, numberToRgb } from './color';
import type { PictureKit } from './kit';

/**
 * How Reality View draws things. The rules are the same everywhere:
 *   measured: stays exactly as it is
 *   theory:   see-through, with a dashed outline
 *   imagined: a faint wireframe
 */
export const HONEST = {
  background: css(numberToRgb(REALITY.backgroundColor)),
  dashes: '#8fd0ff',
  /** The faint lines inside imagined things, and their brighter edges. */
  net: '#8a86d8',
  edge: '#d6ccff',
} as const;

export interface TaggedDrawing {
  tag: Tag;
  /** Where the picture's top left corner goes. */
  x: number;
  y: number;
  width: number;
  height: number;
  depth: number;
  /** Paints the thing as we imagine it. */
  draw: (context: CanvasRenderingContext2D) => void;
  /** Its edge, for the dashes or the wireframe. */
  outline: Path2D;
  /** Extra lines inside, for the wireframe of imagined things. */
  net?: Path2D;
  /** True if the wireframe hides nothing of what is behind it. */
  isHollow?: true;
}

/**
 * Adds something to the world and makes sure it follows the rules above.
 * Returns all its pictures, so that moving parts can be moved together.
 */
export function addTagged(kit: PictureKit, drawing: TaggedDrawing): Phaser.GameObjects.Image[] {
  const { scene, stage, pictures } = kit;
  const { tag, x, y, width, height, depth, draw } = drawing;
  const add = (paint: (context: CanvasRenderingContext2D) => void): Phaser.GameObjects.Image =>
    scene.add.image(x, y, pictures.paint(width, height, paint)).setOrigin(0);

  if (tag === 'measured') return [stage.addMeasured(add(draw), depth)];
  return [
    stage.addPainted(add(draw), depth),
    stage.addHonest(add((context) => drawHonest(context, drawing)), depth),
  ];
}

function drawHonest(
  context: CanvasRenderingContext2D,
  { tag, width, height, draw, outline, net, isHollow }: TaggedDrawing,
): void {
  context.lineCap = 'round';
  context.lineJoin = 'round';
  if (tag === 'theory') {
    const sheet = document.createElement('canvas');
    sheet.width = context.canvas.width;
    sheet.height = context.canvas.height;
    const sheetContext = sheet.getContext('2d');
    sheetContext?.setTransform(context.getTransform());
    if (sheetContext) draw(sheetContext);
    context.globalAlpha = 0.34;
    context.drawImage(sheet, 0, 0, width, height);
    context.globalAlpha = 1;
    context.setLineDash([7, 6]);
    context.lineWidth = 2;
    context.strokeStyle = HONEST.dashes;
    context.stroke(outline);
    return;
  }
  context.fillStyle = HONEST.background;
  if (!isHollow) context.fill(outline);
  if (net) {
    context.lineWidth = 1;
    context.strokeStyle = HONEST.net;
    context.stroke(net);
  }
  context.lineWidth = 1.4;
  context.strokeStyle = HONEST.edge;
  context.globalAlpha = 0.85;
  context.stroke(outline);
}
