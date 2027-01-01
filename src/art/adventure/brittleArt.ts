import { BRITTLE } from '../../config/adventureTuning';
import type { Brittle, Slab } from '../../logic/adventure/brittle';
import { canSee } from '../../view';
import type { Point } from '../field';
import { DEPTH, type ArtKit, type Living, type Moment } from '../kit';
import type { Puffs } from '../puffs';
import { Random } from '../random';
import { Figure } from './figure';

/** The colors of thin ice or crust. */
export interface BrittleLook {
  top: string;
  bottom: string;
  edge: string;
  crack: string;
  /** The dark line around it, so that it can be seen in front of pale things. */
  outline: string;
}

const FALL = { seconds: 0.7, gravity: 900 };
/** It grows back in the last part of the time in which it is gone. */
const GROW_SECONDS = 0.45;
const ROOM = 10;

interface Drawn {
  slab: Slab;
  whole: Figure;
  cracks: Figure;
}

/** Thin platforms. They tremble, break, fall, and grow back. */
export class BrittleArt implements Living {
  private readonly drawn: readonly Drawn[];

  constructor(
    private readonly kit: ArtKit,
    brittle: Brittle,
    look: BrittleLook,
    private readonly puffs: Puffs,
  ) {
    const random = new Random(`${kit.planet.id} thin platforms`);
    this.drawn = brittle.slabs.map((slab) => ({ slab, ...addSlab(kit, slab, look, random) }));
  }

  update(moment: Moment): void {
    const { time } = moment;
    for (const { slab, whole, cracks } of this.drawn) {
      const { x, y, width } = slab.ledge;
      const middle = x + width / 2;
      if (!canSee(moment, middle, 200)) {
        whole.hide();
        cracks.hide();
        continue;
      }
      const { crackingFor, goneFor } = slab;
      if (goneFor !== undefined) {
        cracks.hide();
        this.placeGone(whole, goneFor, middle, y);
        continue;
      }
      const damage = (crackingFor ?? 0) / BRITTLE.holdSeconds;
      const shake = this.kit.isStill() ? 0 : Math.sin(time * 74) * 2.2 * damage;
      whole.place({ x: middle + shake, y });
      if (damage > 0) cracks.place({ x: middle + shake, y, alpha: Math.min(1, damage * 1.6) });
      else cracks.hide();
    }
  }

  /** Little clouds along the platform when it breaks. */
  break(x: number, y: number): void {
    for (const side of [-28, 0, 28]) this.puffs.burst(x + side, y + 8, 0.6);
  }

  private placeGone(figure: Figure, goneFor: number, x: number, y: number): void {
    const growth = 1 - (BRITTLE.goneSeconds - goneFor) / GROW_SECONDS;
    if (growth > 0) {
      figure.place({ x, y, scaleX: 0.6 + 0.4 * growth, alpha: growth });
    } else if (goneFor < FALL.seconds) {
      const t = goneFor / FALL.seconds;
      figure.place({ x, y: y + (FALL.gravity * goneFor ** 2) / 2, turn: t * 0.2, alpha: 1 - t });
    } else {
      figure.hide();
    }
  }
}

function addSlab(kit: ArtKit, { ledge }: Slab, look: BrittleLook, random: Random): { whole: Figure; cracks: Figure } {
  const width = ledge.width + ROOM * 2;
  const height = 40;
  const points: Point[] = [{ x: ROOM - 5, y: 4 }, { x: width - ROOM + 5, y: 4 }];
  const steps = Math.max(4, Math.round(ledge.width / 18));
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    points.push({ x: ROOM + ledge.width * t, y: 4 + 8 + Math.sin(t * Math.PI) * 8 + random.between(-1, 9) });
  }
  const shape = new Path2D();
  points.forEach(({ x, y }) => shape.lineTo(x, y));
  shape.closePath();
  const lines = new Path2D();
  for (let x = ROOM + 8; x < width - ROOM - 6; x += random.between(16, 30)) {
    lines.moveTo(x, 4);
    lines.lineTo(x + random.between(-7, 7), 11);
    lines.lineTo(x + random.between(-9, 9), 20);
  }
  const figure = (depth: number, draw: (context: CanvasRenderingContext2D) => void, outline: Path2D): Figure =>
    new Figure(kit, { width, height, pivot: { x: width / 2, y: 4 }, depth, outline, draw });

  const whole = figure(DEPTH.land + 2, (context) => {
    const fill = context.createLinearGradient(0, 4, 0, 28);
    fill.addColorStop(0, look.top);
    fill.addColorStop(1, look.bottom);
    context.fillStyle = fill;
    context.fill(shape);
    // A few faint cracks tell from afar that this will not hold for long.
    context.save();
    context.clip(shape);
    context.lineWidth = 1.3;
    context.globalAlpha = 0.55;
    context.strokeStyle = look.crack;
    context.stroke(lines);
    context.restore();
    context.lineJoin = 'round';
    for (const [width, color] of [[4.6, look.outline], [1.6, look.edge]] as const) {
      context.lineWidth = width;
      context.strokeStyle = color;
      context.stroke(shape);
    }
  }, shape);
  const cracks = figure(DEPTH.land + 3, (context) => {
    context.lineCap = 'round';
    context.lineWidth = 3;
    context.strokeStyle = look.crack;
    context.stroke(lines);
  }, lines);
  return { whole, cracks };
}
