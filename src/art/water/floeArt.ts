import type Phaser from 'phaser';
import type { Floe } from '../../logic/adventure/floes';
import { Agate, type AgateLook } from '../agate';
import { css, rgb } from '../color';
import { areaAround, type Point } from '../field';
import { DEPTH, type ArtKit, type Living, type Moment } from '../kit';
import { drawWireStone, paintStone } from '../land';
import { Random } from '../random';

type Image = Phaser.GameObjects.Image;

/** How deep the ice reaches down. A floe that never moves is the tip of something bigger. */
const DEEP = { drifting: 38, steady: 92 } as const;
/** The foam in front of a floe is at its brightest at this speed, in pixels per second. */
const FAST = 90;
const FOAM = { width: 44, height: 14 };

/** What makes a floe stand out from white hills and bright water. */
export interface FloeEdge {
  /** The cold shade that gets stronger toward its underside. */
  under: string;
  /** The dark line around it. */
  outline: string;
}

/** One picture, and where it belongs as long as nothing moves. */
interface Placed {
  image: Image;
  home: Point;
}

interface Piece {
  /** The painted ice, and its wires for Reality View. */
  ice: readonly Placed[];
  /** Foam at its left end and at its right end. */
  foam: readonly [Image, Image];
  x: number;
  y: number;
  width: number;
}

/**
 * Pieces of ice that swim on the water. In an adventure most of them drift, and
 * their pictures follow. In calm mode, all of them stay where they are.
 */
export class FloeArt implements Living {
  /** The ones that drift come first, in the same order as in the adventure. */
  private readonly pieces: readonly Piece[];
  private drifting: readonly Floe[] = [];

  constructor(
    private readonly kit: ArtKit,
    look: AgateLook,
    edge: FloeEdge,
  ) {
    const { planet, adventure } = kit;
    const stone = new Agate(look);
    const random = new Random(`${planet.id} floes`);
    const foam = paintFoam(kit);
    const add = (x: number, y: number, width: number, deep: number): Piece => ({
      ice: addIce(kit, stone, edge, floeShape(random, x, y, width, deep)),
      foam: [addFoam(kit, foam, true), addFoam(kit, foam, false)],
      x,
      y,
      width,
    });
    const plans = adventure?.floes ?? [];
    this.pieces = [
      ...plans.map(({ y, width, stops }) => add(stops[0], y, width, DEEP.drifting)),
      ...planet.layout.ledges
        .filter(({ floe }) => floe === 'steady' || (floe === 'calm' && !adventure))
        .map(({ x, y, width, floe }) => add(x, y, width, floe === 'steady' ? DEEP.steady : DEEP.drifting)),
    ];
  }

  /** From now on, the pictures go wherever these floes go. */
  follow(floes: readonly Floe[]): void {
    this.drifting = floes;
  }

  update({ time }: Moment): void {
    const isStill = this.kit.isStill();
    this.pieces.forEach(({ ice, foam, x, y, width }, i) => {
      const floe = this.drifting[i];
      const way = floe ? floe.x - x : 0;
      const bob = isStill ? 0 : Math.sin(time * 1.3 + i * 1.7) * 1.2;
      for (const { image, home } of ice) image.setPosition(home.x + way, home.y + bob);
      const speed = isStill ? 0 : (floe?.speed ?? 0);
      foam.forEach((image, side) => {
        const isInFront = side === 0 ? speed < 0 : speed > 0;
        const strength = isInFront ? Math.min(1, Math.abs(speed) / FAST) : 0;
        const edge = side === 0 ? x - 8 : x + width + 8;
        image
          .setVisible(strength > 0.02)
          .setAlpha(strength * 0.9)
          .setPosition(edge + way, y + 9 + Math.sin(time * 9 + i) * 1.5);
      });
    });
  }
}

/** Flat on top, with soft corners, and rough where the water has licked at it. */
function floeShape(random: Random, x: number, y: number, width: number, deep: number): Point[] {
  const points: Point[] = [
    { x: x - 4, y: y + 6 }, { x: x - 1, y: y + 1 }, { x: x + 5, y },
    { x: x + width - 5, y }, { x: x + width + 1, y: y + 1 }, { x: x + width + 4, y: y + 6 },
  ];
  const steps = Math.max(5, Math.round(width / 22));
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const down = 13 + Math.sin(t * Math.PI) ** 0.7 * (deep - 13) + random.between(-4, 4);
    points.push({ x: x + width * t + random.between(-3, 3), y: y + down });
  }
  return points;
}

function addIce(kit: ArtKit, stone: Agate, edge: FloeEdge, points: readonly Point[]): Placed[] {
  const { scene, stage, pictures } = kit;
  const area = areaAround(points, 8);
  const add = (draw: (context: CanvasRenderingContext2D) => void): Image =>
    scene.add.image(area.x, area.y, pictures.paint(area.width, area.height, draw)).setOrigin(0);
  const wires = add((context) => {
    context.translate(-area.x, -area.y);
    drawWireStone(context, points);
  });
  const paintIce = paintStone(stone, points, area);
  const painted = add((context) => {
    paintIce(context);
    context.translate(-area.x, -area.y);
    paintEdge(context, points, edge);
  });
  return [
    stage.addPainted(painted, DEPTH.land + 1),
    stage.addHonest(wires, DEPTH.land + 1),
  ].map((image) => ({ image, home: { x: area.x, y: area.y } }));
}

/** The top stays white, because that is where you want to land. */
function paintEdge(context: CanvasRenderingContext2D, points: readonly Point[], { under, outline }: FloeEdge): void {
  const heights = points.map(({ y }) => y);
  const [top, bottom] = [Math.min(...heights), Math.max(...heights)];
  const shape = new Path2D();
  points.forEach(({ x, y }) => shape.lineTo(x, y));
  shape.closePath();
  const shade = context.createLinearGradient(0, top, 0, bottom);
  shade.addColorStop(0, css(rgb(under), 0));
  shade.addColorStop(Math.min(0.3, 9 / (bottom - top)), css(rgb(under), 0.12));
  shade.addColorStop(1, css(rgb(under), 0.88));
  context.fillStyle = shade;
  context.fill(shape);
  context.lineJoin = 'round';
  context.lineWidth = 2.6;
  context.strokeStyle = outline;
  context.stroke(shape);
}

function paintFoam({ pictures }: ArtKit): string {
  const { width, height } = FOAM;
  const random = new Random('foam');
  return pictures.paint(width, height, (context) => {
    context.fillStyle = '#ffffff';
    for (let i = 0; i < 16; i++) {
      const t = i / 15;
      const size = random.between(1.4, 4.6) * (1 - t * 0.7);
      context.globalAlpha = 0.9 - t * 0.6;
      context.beginPath();
      context.arc(6 + t * (width - 12), height / 2 + random.between(-3, 3), size, 0, Math.PI * 2);
      context.fill();
    }
  });
}

/** The foam is thickest at the ice, and gets thinner farther away. */
function addFoam({ scene, stage }: ArtKit, picture: string, isLeft: boolean): Image {
  const image = scene.add.image(0, 0, picture).setOrigin(isLeft ? 0.8 : 0.2, 0.5).setFlipX(isLeft);
  return stage.addPainted(image.setVisible(false), DEPTH.explorer + 6);
}
