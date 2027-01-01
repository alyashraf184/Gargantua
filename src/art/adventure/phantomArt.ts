import type { Adventure } from '../../data/adventure';
import type { Ledge } from '../../data/types';
import type { Wall } from '../../logic/terrain';
import { canSee } from '../../view';
import { areaAround, type Point } from '../field';
import { createGlow } from '../glow';
import { HONEST } from '../honest';
import { DEPTH, type ArtKit, type Living, type Moment } from '../kit';
import { Random } from '../random';

/** Violet is the color of the IMAGINED tag, so it is the color of these stones, too. */
const BANDS = ['#5b46a3', '#8d78d8', '#3e2f7c', '#b3a2f0', '#e6deff', '#6b56b8', '#a08ce6'];
const EDGE = '#efe9ff';
const SPARKS_PER_STONE = 4;

interface Stone {
  images: Phaser.GameObjects.Image[];
  sparks: Phaser.GameObjects.Image[];
  area: { x: number; y: number; width: number; height: number };
  phase: number;
}

/**
 * Dream stones: platforms and walls that somebody made up. They shimmer, and in
 * Reality View only a dotted line remembers where they were.
 */
export class PhantomArt implements Living {
  private readonly stones: Stone[] = [];

  constructor(
    private readonly kit: ArtKit,
    { phantoms }: Adventure,
  ) {
    const random = new Random(`${kit.planet.id} dream stones`);
    for (const ledge of phantoms) this.add(slab(ledge, random), DEPTH.land + 1, random);
    for (const wall of kit.terrain.walls) this.add(monolith(wall, random), DEPTH.targets - 6, random);
  }

  update(moment: Moment): void {
    const { time } = moment;
    const isStill = this.kit.isStill();
    for (const { images, sparks, area, phase } of this.stones) {
      const isInView = canSee(moment, area.x + area.width / 2, area.width / 2 + 60);
      for (const image of images) {
        const shimmer = isStill ? 0.9 : 0.86 + 0.1 * Math.sin(time * 1.7 + phase);
        image.setVisible(isInView).setAlpha(shimmer);
      }
      sparks.forEach((spark, i) => {
        const t = isStill ? (i + 0.5) / sparks.length : (time * 0.22 + phase + i / sparks.length) % 1;
        spark
          .setVisible(isInView)
          .setPosition(
            area.x + area.width * (0.5 + 0.44 * Math.sin(phase * 7 + i * 2.4)),
            area.y + area.height * (1 - t) - t * 26,
          )
          .setAlpha(Math.sin(t * Math.PI) * 0.7);
      });
    }
  }

  private add(points: readonly Point[], depth: number, random: Random): void {
    const { scene, stage, pictures } = this.kit;
    const area = areaAround(points, 10);
    const local = points.map(({ x, y }) => ({ x: x - area.x, y: y - area.y }));
    const painted = pictures.paint(area.width, area.height, (context) => paintDream(context, local));
    const honest = pictures.paint(area.width, area.height, (context) => {
      context.setLineDash([3, 9]);
      context.lineCap = 'round';
      context.lineWidth = 1.6;
      context.strokeStyle = HONEST.net;
      context.stroke(outlineOf(local));
    });
    const put = (picture: string): Phaser.GameObjects.Image =>
      scene.add.image(area.x, area.y, picture).setOrigin(0);
    stage.addHonest(put(honest), depth);
    const sparks = Array.from({ length: SPARKS_PER_STONE }, () =>
      stage.addPainted(createGlow(scene, 0xcdbdff).setDisplaySize(15, 15), depth + 1),
    );
    this.stones.push({
      images: [stage.addPainted(put(painted), depth)],
      sparks,
      area,
      phase: random.between(0, 6),
    });
  }
}

function outlineOf(points: readonly Point[]): Path2D {
  const path = new Path2D();
  points.forEach(({ x, y }) => path.lineTo(x, y));
  path.closePath();
  return path;
}

/** The same shape again and again, a bit smaller each time, like rings in a stone. */
function paintDream(context: CanvasRenderingContext2D, points: readonly Point[]): void {
  const middle = {
    x: points.reduce((sum, { x }) => sum + x, 0) / points.length,
    y: points.reduce((sum, { y }) => sum + y, 0) / points.length,
  };
  context.lineJoin = 'round';
  context.save();
  context.clip(outlineOf(points));
  const rings = 13;
  for (let i = 0; i < rings; i++) {
    const share = 1 - i / rings;
    const ring = points.map(({ x, y }) => ({
      x: middle.x + (x - middle.x) * share,
      y: middle.y + (y - middle.y) * share + Math.sin(x * 0.05 + i) * 1.6,
    }));
    context.fillStyle = BANDS[i % BANDS.length]!;
    context.globalAlpha = 0.9;
    context.fill(outlineOf(ring));
  }
  context.restore();
  context.globalAlpha = 1;
  context.lineWidth = 2.4;
  context.strokeStyle = EDGE;
  context.stroke(outlineOf(points));
}

/** A flat top to stand on, and a point below, like a floating piece of crystal. */
function slab({ x, y, width }: Ledge, random: Random): Point[] {
  const points: Point[] = [{ x: x - 5, y }, { x: x + width + 5, y }];
  const steps = Math.max(4, Math.round(width / 20));
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const thickness = 9 + Math.sin(t * Math.PI) * 20 + random.between(-3, 6);
    points.push({ x: x + width * t, y: y + thickness });
  }
  return points;
}

function monolith({ x, width, top, bottom }: Wall, random: Random): Point[] {
  const steps = Math.max(4, Math.round((bottom - top) / 36));
  const side = (at: number): Point[] =>
    Array.from({ length: steps + 1 }, (_, i) => ({
      x: at + random.between(-4, 4),
      y: bottom + 12 - ((bottom + 12 - top) * i) / steps,
    }));
  const peak = { x: x + width * 0.42, y: top - 16 };
  return [...side(x), peak, ...side(x + width).reverse()];
}
