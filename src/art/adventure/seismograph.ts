import type Phaser from 'phaser';
import { createGlow } from '../glow';
import { DEPTH, type ArtKit, type Moment } from '../kit';
import { METAL, plate, polygon, rod } from '../props';
import { Figure } from './figure';
import { addHorn } from './items';
import { BROKEN_LAMP, light, type Machine } from './machines';

const BOX = { width: 190, height: 150 };
/** The paper that turns on a drum, and the wave that somebody has to write on it. */
const PAPER = { x: -34, y: 62, width: 84, height: 46 };
/** Where the three horns belong, measured from the middle of the foot. */
const HOLDERS = [
  { x: 26, y: 112, turn: -0.5, size: 0.9 },
  { x: 56, y: 120, turn: 0, size: 1.15 },
  { x: 84, y: 104, turn: 0.55, size: 0.85 },
] as const;
/** So many little strokes make the line on the paper. */
const STROKES = 15;

/** A machine that listens to the ground and draws a line of what it hears. */
export class Seismograph implements Machine {
  isWorking = false;
  private readonly box: Figure;
  private readonly horns: readonly Figure[];
  private readonly strokes: readonly Figure[];
  private readonly lamp: Phaser.GameObjects.Image;

  constructor(
    private readonly kit: ArtKit,
    private readonly x: number,
    private readonly y: number,
  ) {
    this.horns = HOLDERS.map(() => addHorn(kit, { depth: DEPTH.targets, standsOn: 'pipe' }));
    this.box = addBox(kit);
    this.strokes = Array.from({ length: STROKES }, () => addStroke(kit));
    this.lamp = kit.stage.addPainted(createGlow(kit.scene, BROKEN_LAMP), DEPTH.targets + 3);
  }

  update({ time }: Moment): void {
    const { x, y, kit, isWorking } = this;
    const isStill = kit.isStill();
    this.box.place({ x, y: y + 5 });
    this.horns.forEach((horn, i) => {
      const { x: across, y: up, turn, size } = HOLDERS[i];
      if (!isWorking) {
        horn.hide();
        return;
      }
      const sway = isStill ? 0 : Math.sin(time * 2.2 + i * 1.7) * 0.07;
      horn.place({ x: x + across, y: y - up + 26, turn: turn + sway, scaleX: size, scaleY: size });
    });
    const left = x + PAPER.x - PAPER.width / 2 + 6;
    this.strokes.forEach((stroke, i) => {
      // A flat line as long as nobody listens, and wild mountains once it works.
      const t = (isStill ? 0 : time * 5) + i * 0.9;
      const height = isWorking ? 0.18 + 0.82 * Math.abs(Math.sin(t) * Math.sin(t * 0.37 + 1)) : 0.06;
      stroke.place({ x: left + (i / (STROKES - 1)) * (PAPER.width - 12), y: y - PAPER.y, scaleY: height });
    });
    light(this.lamp.setPosition(x + 52, y - 38), isWorking, time, isStill);
  }
}

function addBox(kit: ArtKit): Figure {
  const { width, height } = BOX;
  const [middle, foot] = [78, height - 5];
  const base = polygon([[middle - 72, foot], [middle - 66, foot - 20], [middle + 92, foot - 20], [middle + 98, foot]]);
  const body = new Path2D();
  body.roundRect(middle - 88 + 14, foot - 92, 80 + 12, 74, 9);
  const cabinet = new Path2D();
  cabinet.roundRect(middle + 22, foot - 74, 66, 56, 8);
  const paper = new Path2D();
  paper.roundRect(middle + PAPER.x - PAPER.width / 2, foot - PAPER.y - PAPER.height / 2, PAPER.width, PAPER.height, 5);
  const pipes = HOLDERS.map(({ x, y }) => ({
    from: { x: middle + 24 + (x - 20) * 0.66, y: foot - 70 },
    to: { x: middle + x, y: foot - y + 26 },
  }));
  const screen = new Path2D();
  screen.arc(middle + 52, foot - 38, 9, 0, Math.PI * 2);
  const outline = new Path2D();
  for (const part of [base, body, cabinet, paper]) outline.addPath(part);
  const net = new Path2D();
  for (const { from, to } of pipes) {
    net.moveTo(from.x, from.y);
    net.lineTo(to.x, to.y);
  }
  net.addPath(screen);
  return new Figure(kit, {
    width,
    height,
    pivot: { x: middle, y: foot },
    depth: DEPTH.targets + 1,
    outline,
    net,
    draw: (context) => {
      for (const { from, to } of pipes) rod(context, from, to, 6, METAL.shade);
      plate(context, base, METAL.shade);
      plate(context, cabinet, METAL.trim);
      plate(context, body, METAL.shell);
      plate(context, paper, '#fffaf0');
      context.strokeStyle = 'rgba(196, 112, 60, 0.35)';
      context.lineWidth = 1;
      for (let i = 1; i < 5; i++) {
        const y = foot - PAPER.y - PAPER.height / 2 + (i * PAPER.height) / 5;
        context.beginPath();
        context.moveTo(middle + PAPER.x - PAPER.width / 2 + 3, y);
        context.lineTo(middle + PAPER.x + PAPER.width / 2 - 3, y);
        context.stroke();
      }
      plate(context, screen, METAL.dark);
      for (const x of [34, 44, 60, 70]) {
        context.beginPath();
        context.arc(middle + x, foot - 62, 2.4, 0, Math.PI * 2);
        context.fillStyle = METAL.outline;
        context.fill();
      }
    },
  });
}

/** One stroke of the pen. It gets longer and shorter. */
function addStroke(kit: ArtKit): Figure {
  const [width, height] = [10, 40];
  const line = polygon([[width / 2, 2], [width / 2, height - 2]], false);
  return new Figure(kit, {
    width,
    height,
    depth: DEPTH.targets + 2,
    outline: line,
    isHollow: true,
    draw: (context) => {
      context.lineCap = 'round';
      context.lineWidth = 3.4;
      context.strokeStyle = '#c4462e';
      context.stroke(line);
    },
  });
}
