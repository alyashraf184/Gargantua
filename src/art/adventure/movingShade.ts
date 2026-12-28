import type Phaser from 'phaser';
import type { Stretch } from '../../data/types';
import { DEPTH, type ArtKit } from '../kit';

const COLOR = 0x08040e;
/** The shade begins this high above the ground, and it is half as dark in the middle. */
const TOP = 176;
const MIDDLE = 84;
const DARKNESS = { middle: 0.3, ground: 0.72 } as const;
/** Everything below the surface is equally dark, also a hole. It ends softly, a little inside the ground. */
const BELOW = 16;
/** The shade is put together from upright pieces of this width, so it can follow a slope. */
const PIECE = 10;
/** Holes are filled with shade up to their edge, if their edge is this many pieces away. */
const LOOKS_AROUND = 7;
/** A step in the ground is found this exactly, in pixels. */
const EXACT = 0.5;
/** Both ends get softer over this many pixels. */
const SOFT_ENDS = 40;

/** One side of an upright piece. */
interface Edge {
  x: number;
  ground: number;
  /** Where the shade would end if all holes in the ground were filled. */
  surface: number;
  strength: number;
}

/** A shade that moves along the ground. It is as dark as the shade below a roof. */
export class MovingShade {
  private readonly pen: Phaser.GameObjects.Graphics;

  constructor(private readonly kit: ArtKit) {
    this.pen = kit.stage.addPainted(kit.scene.add.graphics(), DEPTH.air - 2);
  }

  /** @param strength from 0 (gone) to 1 */
  show(place: Stretch, strength: number): void {
    this.pen.clear();
    const edges = this.findEdges(place, strength);
    for (let i = 1; i < edges.length; i++) {
      const [left, right] = [edges[i - 1], edges[i]];
      if (Math.abs(right.ground - left.ground) < PIECE * 1.6) {
        this.drawPiece(left, right);
        continue;
      }
      // At a cliff the ground jumps, so each side of it keeps its own height.
      const x = this.findCliff(left, right);
      const t = (x - left.x) / (right.x - left.x);
      const surface = left.surface + (right.surface - left.surface) * t;
      const strength = left.strength + (right.strength - left.strength) * t;
      this.drawPiece(left, { x, surface, strength, ground: left.ground });
      this.drawPiece({ x, surface, strength, ground: right.ground }, right);
    }
  }

  hide(): void {
    this.pen.clear();
  }

  /** Cuts the piece in half again and again, and always keeps the half with the step in it. */
  private findCliff(left: Edge, right: Edge): number {
    const { terrain } = this.kit;
    const between = (left.ground + right.ground) / 2;
    let [from, to] = [left.x, right.x];
    while (to - from > EXACT) {
      const middle = (from + to) / 2;
      if (terrain.groundY(middle) > between === left.ground > between) from = middle;
      else to = middle;
    }
    return (from + to) / 2;
  }

  private findEdges({ from, to }: Stretch, strength: number): Edge[] {
    const { terrain } = this.kit;
    const pieces = Math.ceil((to - from) / PIECE);
    const width = (to - from) / pieces;
    const more = LOOKS_AROUND * 2;
    const ground = Array.from({ length: pieces + 1 + more * 2 }, (_, i) => terrain.groundY(from + (i - more) * width));
    const around = (list: readonly number[], i: number): readonly number[] =>
      list.slice(Math.max(0, i - LOOKS_AROUND), i + LOOKS_AROUND + 1);
    const filled = ground.map((_, i) => Math.min(...around(ground, i)));
    return Array.from({ length: pieces + 1 }, (_, i) => {
      const near = around(filled, i + more);
      const inside = Math.min(i, pieces - i) * (width / SOFT_ENDS);
      return {
        x: from + i * width,
        ground: ground[i + more],
        surface: near.reduce((sum, y) => sum + y, 0) / near.length,
        strength: strength * Math.min(1, inside),
      };
    });
  }

  private drawPiece(left: Edge, right: Edge): void {
    const rows = [left, right].map(({ ground, surface, strength }) => [
      { y: surface - TOP, alpha: 0 },
      { y: surface - MIDDLE, alpha: strength * DARKNESS.middle },
      { y: surface, alpha: strength * DARKNESS.ground },
      { y: ground, alpha: strength * DARKNESS.ground },
      { y: ground + BELOW, alpha: 0 },
    ]);
    for (let row = 1; row < rows[0].length; row++) {
      const [a, b] = rows.map((side) => side[row - 1]);
      const [c, d] = rows.map((side) => side[row]);
      this.pen
        .fillGradientStyle(COLOR, COLOR, COLOR, COLOR, a.alpha, b.alpha, c.alpha)
        .fillTriangle(left.x, a.y, right.x, b.y, left.x, c.y)
        .fillGradientStyle(COLOR, COLOR, COLOR, COLOR, b.alpha, d.alpha, c.alpha)
        .fillTriangle(right.x, b.y, right.x, d.y, left.x, c.y);
    }
  }
}
