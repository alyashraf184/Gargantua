import { css, rgb } from './color';
import type { Area, Outline } from './field';
import { Random } from './random';

/**
 * The honest version of a landscape: a net of thin triangles under one bright
 * line. The line is the ground you walk on, so it always has to be easy to see.
 */
export interface WireLook {
  seed: string;
  /** Hides whatever is behind this land. */
  background: string;
  color: string;
  /** Average width of a triangle. */
  spacing: number;
  /** How visible the net is right under the surface. It fades further down. */
  strength: number;
  /** The line on top, and how far it glows. */
  edge: { color: string; width: number; strength: number; glow: number };
}

interface Knot {
  x: number;
  y: number;
}

const ROWS = 9;

export class WireLand {
  /** Rows of knots, from the surface downward. */
  private readonly rows: Knot[][] = [];
  /** For each square between four knots: which way its diagonal goes. */
  private readonly leansRight: boolean[][] = [];
  private readonly surface: Knot[] = [];

  constructor(
    outline: Outline,
    private readonly area: Area,
    private readonly look: WireLook,
  ) {
    const random = new Random(look.seed);
    const { spacing } = look;
    const columns = Math.ceil(area.width / spacing) + 3;

    let depth = 0;
    for (let row = 0; row < ROWS; row++) {
      const knots: Knot[] = [];
      for (let column = 0; column < columns; column++) {
        const wander = row === 0 ? 0.2 : 0.34;
        const x = area.x + (column - 1 + (row % 2) / 2 + random.between(-wander, wander)) * spacing;
        // Deeper rows are smoother than the ground above them.
        const smooth = averageGround(outline, x, 40 + row * 45);
        const own = outline.groundY(x);
        const base = own + (smooth - own) * Math.min(1, row / 4);
        const wobble = row === 0 ? 0 : random.between(-0.22, 0.22) * spacing;
        knots.push({ x, y: base + depth + wobble });
      }
      this.rows.push(knots);
      this.leansRight.push(knots.map(() => random.chance(0.5)));
      depth += spacing * (0.6 + row * 0.13);
    }

    const cliffs = [...outline.cliffs].sort((a, b) => a.x - b.x);
    let next = 0;
    for (let x = area.x; x <= area.x + area.width; x += 4) {
      while (next < cliffs.length && cliffs[next].x <= x) {
        const { x: cliffX, top, bottom } = cliffs[next++];
        const comesFromAbove = outline.groundY(cliffX - 0.5) < outline.groundY(cliffX + 0.5);
        this.surface.push({ x: cliffX, y: comesFromAbove ? top : bottom });
        this.surface.push({ x: cliffX, y: comesFromAbove ? bottom : top });
      }
      this.surface.push({ x, y: outline.groundY(x) });
    }
  }

  paint(context: CanvasRenderingContext2D, tile: Area): void {
    const { look, area } = this;
    context.save();
    context.translate(-tile.x, -tile.y);

    // Keep the net inside the land.
    context.save();
    context.beginPath();
    this.traceSurface(context);
    context.lineTo(area.x + area.width, area.y + area.height);
    context.lineTo(area.x, area.y + area.height);
    context.clip();
    context.fillStyle = look.background;
    context.fillRect(tile.x, tile.y, tile.width, tile.height);
    this.paintNet(context, tile);
    context.restore();

    const { color, width, strength, glow } = look.edge;
    context.lineJoin = 'round';
    context.lineWidth = width;
    context.strokeStyle = css(rgb(color), strength);
    context.shadowColor = css(rgb(color), strength);
    context.beginPath();
    this.traceSurface(context);
    // Unlike everything else, a shadow is measured in dots and not in our pixels.
    const sharpness = context.getTransform().a;
    for (const blurriness of [glow, glow / 3]) {
      context.shadowBlur = blurriness * sharpness;
      context.stroke();
    }
    context.restore();
  }

  private paintNet(context: CanvasRenderingContext2D, tile: Area): void {
    const color = rgb(this.look.color);
    const room = this.look.spacing * 2;
    const isNear = ({ x }: Knot): boolean => x > tile.x - room && x < tile.x + tile.width + room;
    context.lineWidth = 1;

    this.rows.forEach((row, r) => {
      const opacity = this.look.strength * (1 - r / ROWS) ** 1.5;
      const below = this.rows[r + 1];
      context.beginPath();
      const line = (from: Knot, to: Knot): void => {
        context.moveTo(from.x, from.y);
        context.lineTo(to.x, to.y);
      };
      row.forEach((knot, column) => {
        const right = row[column + 1];
        if (!right || !isNear(knot)) return;
        if (r > 0) line(knot, right);
        if (!below) return;
        line(knot, below[column]);
        if (this.leansRight[r][column]) line(knot, below[column + 1]);
        else line(right, below[column]);
      });
      context.strokeStyle = css(color, opacity);
      context.stroke();

      context.fillStyle = css(color, Math.min(1, opacity * 1.8));
      for (const knot of row) {
        if (isNear(knot)) context.fillRect(knot.x - 1.2, knot.y - 1.2, 2.4, 2.4);
      }
    });
  }

  private traceSurface(context: CanvasRenderingContext2D): void {
    this.surface.forEach(({ x, y }, index) => {
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    });
  }
}

function averageGround(outline: Outline, x: number, reach: number): number {
  let sum = 0;
  const samples = 7;
  for (let i = 0; i < samples; i++) {
    sum += outline.groundY(x + ((i / (samples - 1)) * 2 - 1) * reach);
  }
  return sum / samples;
}
