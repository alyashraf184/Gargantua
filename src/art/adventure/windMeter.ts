import type Phaser from 'phaser';
import { createGlow } from '../glow';
import { DEPTH, type ArtKit, type Moment } from '../kit';
import { METAL, plate, polygon, rod } from '../props';
import { Figure } from './figure';
import { WIND_CUP } from './items';
import { BROKEN_LAMP, light, type Machine } from './machines';

const BOX = { width: 150, height: 176, middle: 75, foot: 171 };
/** How high the cups turn above the deck, and how far away from the mast. */
const HUB = 146;
const ARM = 56;
const CUPS = 3;
const CUP = 15;
/** Turns per second, in radians. */
const PACE = 7.5;
/** Without its cups, the arms just stand around like this. */
const BROKEN_ANGLE = 0.5;

/** One cup is put together from its round back and its opening. */
interface Cup {
  arm: Figure;
  half: Figure;
  inside: Figure;
  outside: Figure;
}

/** Three cups that spin around a mast. The faster they turn, the stronger the wind. */
export class WindMeter implements Machine {
  isWorking = false;
  private readonly body: Figure;
  private readonly needle: Figure;
  private readonly knob: Figure;
  private readonly cups: readonly Cup[];
  private readonly lamp: Phaser.GameObjects.Image;
  private angle = BROKEN_ANGLE;
  private pace = 0;

  constructor(
    private readonly kit: ArtKit,
    private readonly x: number,
    private readonly y: number,
  ) {
    this.body = addBody(kit);
    this.cups = Array.from({ length: CUPS }, () => ({
      arm: addArm(kit),
      outside: addOpening(kit, WIND_CUP.front),
      half: addHalf(kit),
      inside: addOpening(kit, WIND_CUP.inside),
    }));
    this.knob = addKnob(kit);
    this.needle = addNeedle(kit);
    this.lamp = kit.stage.addPainted(createGlow(kit.scene, BROKEN_LAMP), DEPTH.targets + 4);
  }

  update({ seconds, time }: Moment): void {
    const { x, y, kit, isWorking } = this;
    const isStill = kit.isStill();
    if (!isStill) {
      this.pace += (Number(isWorking) * PACE - this.pace) * (1 - Math.exp(-0.9 * seconds));
      this.angle += this.pace * seconds;
    }
    this.body.place({ x, y: y + 4 });
    this.knob.place({ x, y: y - HUB });
    this.cups.forEach((cup, i) => this.placeCup(cup, this.angle + (i / CUPS) * Math.PI * 2));
    const share = isStill ? Number(isWorking) : this.pace / PACE;
    const tremble = isStill ? 0 : Math.sin(time * 31) * 0.05 * share;
    this.needle.place({ x, y: y - 34, turn: -1.9 + 3.3 * share + tremble });
    light(this.lamp.setPosition(x + 34, y - 58), isWorking, time, isStill);
  }

  /** The cups run in a circle around the mast. From the side, that looks like going left and right. */
  private placeCup({ arm, half, inside, outside }: Cup, angle: number): void {
    const [across, near] = [Math.cos(angle), Math.sin(angle)];
    const at = { x: this.x + across * ARM, y: this.y - HUB + near * 3 };
    arm.place({ x: this.x, y: this.y - HUB, scaleX: across, turn: Math.atan2(near * 3, ARM) * Math.sign(across || 1) });
    if (!this.isWorking) {
      for (const part of [half, inside, outside]) part.hide();
      return;
    }
    // The round back always flies ahead. On the right side it looks at us, and on the left side the opening does.
    half.place({ ...at, scaleX: near > 0 ? -1 : 1 });
    const [seen, other] = across > 0 ? [outside, inside] : [inside, outside];
    seen.place({ ...at, scaleX: Math.max(0.12, Math.abs(across)) });
    other.hide();
  }
}

function addBody(kit: ArtKit): Figure {
  const { width, height, middle, foot } = BOX;
  const legs = [[[middle, 98], [middle - 34, foot - 6]], [[middle, 98], [middle + 34, foot - 6]]] as const;
  const box = new Path2D();
  box.roundRect(middle - 30, foot - 62, 60, 52, 9);
  const base = polygon([[middle - 52, foot], [middle - 44, foot - 12], [middle + 44, foot - 12], [middle + 52, foot]]);
  const dial = new Path2D();
  dial.arc(middle, foot - 38, 18, 0, Math.PI * 2);
  const mast = polygon([[middle, foot - 60], [middle, foot - HUB]], false);
  const outline = new Path2D();
  for (const part of [base, box, mast, ...legs.map((leg) => polygon(leg, false))]) outline.addPath(part);
  return new Figure(kit, {
    width,
    height,
    pivot: { x: middle, y: foot },
    depth: DEPTH.targets,
    outline,
    net: dial,
    draw: (context) => {
      for (const [from, to] of legs) rod(context, { x: from[0], y: from[1] }, { x: to[0], y: to[1] }, 4, METAL.shade);
      rod(context, { x: middle, y: foot - 60 }, { x: middle, y: foot - HUB }, 6, METAL.shell);
      plate(context, base, METAL.shade);
      plate(context, box, METAL.trim);
      plate(context, dial, '#fffaf0');
      // Calm on the left, and far too much on the right.
      const parts = [['#5fc9bd', -1.9, -0.8], ['#f0c552', -0.8, 0.5], ['#e2603f', 0.5, 1.6]] as const;
      context.lineCap = 'butt';
      context.lineWidth = 5;
      for (const [color, from, to] of parts) {
        context.strokeStyle = color;
        context.beginPath();
        context.arc(middle, foot - 38, 13, from - Math.PI / 2, to - Math.PI / 2);
        context.stroke();
      }
    },
  });
}

/** Looks up when it is not turned. */
function addNeedle(kit: ArtKit): Figure {
  const needle = polygon([[4, 15], [6, 2], [8, 15]]);
  return new Figure(kit, {
    width: 12,
    height: 20,
    pivot: { x: 6, y: 15 },
    depth: DEPTH.targets + 1,
    outline: needle,
    draw: (context) => {
      context.fillStyle = METAL.outline;
      context.fill(needle);
      context.beginPath();
      context.arc(6, 15, 3, 0, Math.PI * 2);
      context.fill();
    },
  });
}

function addArm(kit: ArtKit): Figure {
  const line = polygon([[4, 5], [ARM + 4, 5]], false);
  return new Figure(kit, {
    width: ARM + 8,
    height: 10,
    pivot: { x: 4, y: 5 },
    depth: DEPTH.targets + 1,
    outline: line,
    isHollow: true,
    draw: (context) => rod(context, { x: 4, y: 5 }, { x: ARM + 4, y: 5 }, 3, METAL.shade),
  });
}

function addKnob(kit: ArtKit): Figure {
  const knob = new Path2D();
  knob.arc(12, 12, 9, 0, Math.PI * 2);
  return new Figure(kit, {
    width: 24,
    height: 24,
    depth: DEPTH.targets + 4,
    outline: knob,
    draw: (context) => plate(context, knob, METAL.trim),
  });
}

/** Half a ball. Its round side looks to the right. */
function addHalf(kit: ArtKit): Figure {
  const size = CUP * 2 + 8;
  const middle = size / 2;
  const half = new Path2D();
  half.arc(middle, middle, CUP, -Math.PI / 2, Math.PI / 2);
  half.closePath();
  return new Figure(kit, {
    width: size,
    height: size,
    depth: DEPTH.targets + 2,
    outline: half,
    draw: (context) => {
      const enamel = context.createLinearGradient(0, middle - CUP, 0, middle + CUP);
      for (const [at, color] of WIND_CUP.back) enamel.addColorStop(at, color);
      plate(context, half, enamel);
    },
  });
}

/** The opening of a cup, which gets narrower when the cup turns away. */
function addOpening(kit: ArtKit, color: string): Figure {
  const size = CUP * 2 + 8;
  const disc = new Path2D();
  disc.arc(size / 2, size / 2, CUP, 0, Math.PI * 2);
  return new Figure(kit, {
    width: size,
    height: size,
    depth: DEPTH.targets + 3,
    outline: disc,
    draw: (context) => plate(context, disc, color),
  });
}
