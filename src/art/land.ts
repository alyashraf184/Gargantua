import type { Ledge } from '../data/types';
import { ledgeY } from '../logic/terrain';
import { Agate } from './agate';
import { css, rgb } from './color';
import { areaAround, fieldBelow, fieldInside, type Area, type Point } from './field';
import { HONEST } from './honest';
import { DEPTH, type ArtKit, type PictureKit } from './kit';
import { Random } from './random';
import { highest } from './ridges';
import { WireLand } from './wireLand';

/** The ground you walk on, painted and as a wireframe. */
export function addLand(kit: ArtKit, stone: Agate): void {
  const { terrain, stage, pictures, planet } = kit;
  // A little wider than the world, so the layers do not bend at its ends.
  const area: Area = { x: -8, y: 0, width: terrain.width + 16, height: terrain.height };
  const topOf = (from: number, to: number): number => highest(terrain, from, to) - 24;

  const net = new WireLand(terrain, area, {
    seed: planet.id,
    background: HONEST.background,
    color: HONEST.net,
    spacing: 58,
    strength: 0.5,
    edge: { color: HONEST.edge, width: 2, strength: 0.95, glow: 16 },
  });
  const paintStone = stone.cut(fieldBelow(terrain, area));
  for (const image of pictures.tiles(area, topOf, paintStone)) {
    stage.addPainted(image, DEPTH.land);
  }
  for (const image of pictures.tiles(area, topOf, (context, tile) => net.paint(context, tile))) {
    stage.addHonest(image, DEPTH.land);
  }
}

/** The stone shelves you can jump onto from below. */
export function addLedges(kit: ArtKit, stone: Agate): void {
  const random = new Random(`${kit.planet.id} ledges`);
  for (const ledge of kit.planet.layout.ledges) {
    // Floes are made of ice, and they swim. See FloeArt.
    if (ledge.floe) continue;
    addStone(kit, stone, shelfUnder(ledge, random), DEPTH.land);
  }
}

/** Paints one closed shape, with a wireframe twin for Reality View. */
export function addStone(
  kit: PictureKit,
  stone: Agate,
  points: readonly Point[],
  depth: number,
): void {
  const { scene, stage, pictures } = kit;
  const area = areaAround(points, 8);
  const painted = pictures.paint(area.width, area.height, paintStone(stone, points, area));
  const honest = pictures.paint(area.width, area.height, (context) => {
    context.translate(-area.x, -area.y);
    drawWireStone(context, points);
  });
  stage.addPainted(scene.add.image(area.x, area.y, painted).setOrigin(0), depth);
  stage.addHonest(scene.add.image(area.x, area.y, honest).setOrigin(0), depth);
}

/** Gets ready to paint one closed shape into a picture of the size of the area. */
export function paintStone(
  stone: Agate,
  points: readonly Point[],
  area: Area,
): (context: CanvasRenderingContext2D) => void {
  const cut = stone.cut(fieldInside(points, area));
  return (context) => cut(context, area);
}

/** The outline of a shape, and lines from its corners to a point inside. */
export function drawWireStone(context: CanvasRenderingContext2D, points: readonly Point[]): void {
  const middleX = points.reduce((sum, point) => sum + point.x, 0) / points.length;
  const middleY = points.reduce((sum, point) => sum + point.y, 0) / points.length;
  const trace = (): void => {
    context.beginPath();
    points.forEach(({ x, y }) => context.lineTo(x, y));
    context.closePath();
  };
  trace();
  context.fillStyle = HONEST.background;
  context.fill();

  context.lineJoin = 'round';
  context.lineWidth = 1;
  context.strokeStyle = css(rgb(HONEST.net), 0.5);
  context.beginPath();
  points.forEach(({ x, y }, index) => {
    if (index % 2 === 0) return;
    context.moveTo(x, y);
    context.lineTo(x + (middleX - x) * 0.7, y + (middleY - y) * 0.55);
  });
  context.stroke();

  trace();
  context.lineWidth = 1.5;
  context.strokeStyle = css(rgb(HONEST.edge), 0.75);
  context.stroke();
}

/** Flat on top, rough and tapered below. */
function shelfUnder(ledge: Ledge, random: Random): Point[] {
  const points: Point[] = [
    { x: ledge.x - 6, y: ledgeY(ledge, ledge.x) },
    { x: ledge.x + ledge.width + 6, y: ledgeY(ledge, ledge.x + ledge.width) },
  ];
  const steps = Math.max(4, Math.round(ledge.width / 26));
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const x = ledge.x + ledge.width * t;
    const thickness = 12 + Math.sin(t * Math.PI) ** 0.6 * 20 + random.between(-4, 6);
    points.push({ x: x + random.between(-5, 5), y: ledgeY(ledge, x) + thickness });
  }
  return points;
}
