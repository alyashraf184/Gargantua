import { METAL, plate, polygon } from './props';

/**
 * How a platform that hangs in the air looks. The surface and the landing both
 * paint it, so it is the same deck in both of them.
 */

/** One propeller, seen from the side. It hangs this far below the hull. */
export const PROPELLER = { width: 104, height: 16, below: 28, ...propeller(104, 16) } as const;

function propeller(width: number, height: number): { outline: Path2D; draw: (context: CanvasRenderingContext2D) => void } {
  const middle = { x: width / 2, y: height / 2 };
  const blades = new Path2D();
  for (const side of [-1, 1]) {
    blades.moveTo(middle.x, middle.y - 2);
    blades.quadraticCurveTo(middle.x + side * 26, middle.y - 6.5, middle.x + side * 48, middle.y - 1);
    blades.quadraticCurveTo(middle.x + side * 26, middle.y + 6, middle.x, middle.y + 2);
    blades.closePath();
  }
  const hub = new Path2D();
  hub.arc(middle.x, middle.y, 5, 0, Math.PI * 2);
  const outline = new Path2D();
  outline.addPath(blades);
  outline.addPath(hub);
  return {
    outline,
    draw: (context) => {
      plate(context, blades, METAL.shell);
      plate(context, hub, METAL.trim);
    },
  };
}

/** The deck itself, with some room around it: its floor begins at (edge, edge). */
export class DeckShape {
  /** Room at the sides and above. */
  static readonly edge = 12;
  /** Room below the hull, for the arms that hold the engines. */
  static readonly below = 40;

  /** Where the engines hang, measured from the left end. A short deck has one in its middle. */
  readonly engines: readonly number[];
  readonly outline = new Path2D();
  /** The lines between its plates. */
  readonly net = new Path2D();
  private readonly floor = new Path2D();
  private readonly hull: Path2D;
  private readonly arms: readonly Path2D[];
  private readonly ends: readonly Path2D[];

  constructor(
    private readonly width: number,
    private readonly height: number,
  ) {
    const [left, right, top] = [DeckShape.edge, DeckShape.edge + width, DeckShape.edge];
    const bottom = top + height;
    this.engines = width < 200 ? [width / 2] : [width * 0.2, width * 0.8];
    this.floor.roundRect(left, top, width, 14, 5);
    this.hull = polygon([[left + 8, top + 13], [right - 8, top + 13], [right - 30, bottom], [left + 30, bottom]]);
    this.arms = this.engines.map((across) => {
      const at = left + across;
      return polygon([[at - 15, bottom - 3], [at + 15, bottom - 3], [at + 6, bottom + 26], [at - 6, bottom + 26]]);
    });
    this.ends = [left + 2, right - 2].map((at) => {
      const lamp = new Path2D();
      lamp.arc(at, top + 12, 6, 0, Math.PI * 2);
      return lamp;
    });
    for (const part of [...this.arms, this.hull, this.floor, ...this.ends]) this.outline.addPath(part);
    for (let at = left + 40; at < right - 20; at += 40) {
      this.net.moveTo(at, top + 14);
      this.net.lineTo(at - 14, bottom);
    }
  }

  draw(context: CanvasRenderingContext2D): void {
    const { width, height } = this;
    const [left, right, top] = [DeckShape.edge, DeckShape.edge + width, DeckShape.edge];
    for (const arm of this.arms) plate(context, arm, METAL.shade);
    const copper = context.createLinearGradient(0, top + 12, 0, top + height);
    for (const [at, color] of [[0, '#f0a860'], [0.35, '#d9823c'], [1, '#8a4532']] as const) copper.addColorStop(at, color);
    plate(context, this.hull, copper);
    context.save();
    context.clip(this.hull);
    context.lineWidth = 2;
    context.strokeStyle = 'rgba(74, 28, 34, 0.45)';
    context.stroke(this.net);
    context.fillStyle = 'rgba(255, 240, 210, 0.75)';
    for (let at = left + 26; at < right - 18; at += 20) {
      context.beginPath();
      context.arc(at, top + 20, 1.7, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
    plate(context, this.floor, METAL.shell);
    // Long boards, and a bit of shade below their front edge.
    context.fillStyle = 'rgba(120, 84, 88, 0.4)';
    context.fillRect(left + 3, top + 9, width - 6, 4);
    for (let at = left + 46; at < right - 10; at += 46) context.fillRect(at, top + 2, 1.6, 10);
    for (const lamp of this.ends) plate(context, lamp, '#ffe6a8');
  }
}
