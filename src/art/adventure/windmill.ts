import type Phaser from 'phaser';
import { createGlow } from '../glow';
import { DEPTH, type ArtKit, type Moment } from '../kit';
import { METAL, plate, polygon } from '../props';
import { Figure } from './figure';
import { BLADE_LENGTH, bladeShape } from './items';
import { BROKEN_LAMP, light, type Machine } from './machines';

/** From the ground to the middle of its wheel. The blades never come close to a head. */
const HUB = 206;
const WHEEL = BLADE_LENGTH * 2 + 40;
/** Turns per second do not matter much here, so this is in radians. */
const PACE = { broken: 0.35, working: 4.2 };

/** A tall windmill. The storm took its blades, and now only the empty hub turns. */
export class Windmill implements Machine {
  isWorking = false;
  private readonly tower: Figure;
  private readonly hub: Figure;
  private readonly wheel: Figure;
  private readonly lamp: Phaser.GameObjects.Image;
  private pace: number = PACE.broken;
  private turn = 0;

  constructor(
    private readonly kit: ArtKit,
    private readonly x: number,
    private readonly y: number,
  ) {
    this.tower = addTower(kit);
    this.hub = addWheel(kit, false);
    this.wheel = addWheel(kit, true);
    this.lamp = kit.stage.addPainted(createGlow(kit.scene, BROKEN_LAMP), DEPTH.targets + 2);
  }

  update({ seconds, time }: Moment): void {
    const { x, y, kit, isWorking } = this;
    const isStill = kit.isStill();
    const goal = isWorking ? PACE.working : PACE.broken;
    this.pace += (goal - this.pace) * (1 - Math.exp(-0.8 * seconds));
    if (!isStill) this.turn += this.pace * seconds;
    this.tower.place({ x, y: y + 4 });
    const [shown, hidden] = isWorking ? [this.wheel, this.hub] : [this.hub, this.wheel];
    shown.place({ x, y: y - HUB, turn: this.turn });
    hidden.hide();
    light(this.lamp.setPosition(x, y - 30), isWorking, time, isStill);
  }
}

function addTower(kit: ArtKit): Figure {
  const width = 76;
  const height = HUB + 16;
  const middle = width / 2;
  const mast = polygon([[middle - 17, height - 4], [middle - 6, 14], [middle + 6, 14], [middle + 17, height - 4]]);
  const head = new Path2D();
  head.roundRect(middle - 12, 4, 24, 18, 7);
  const box = new Path2D();
  box.roundRect(middle - 21, height - 46, 42, 42, 6);
  const rungs = new Path2D();
  for (let y = 40; y < height - 52; y += 17) {
    rungs.moveTo(middle - 5, y);
    rungs.lineTo(middle + 5, y);
  }
  const outline = new Path2D();
  for (const part of [mast, head, box]) outline.addPath(part);
  return new Figure(kit, {
    width,
    height,
    pivot: { x: middle, y: height - 4 },
    depth: DEPTH.targets,
    outline,
    net: rungs,
    draw: (context) => {
      const shell = context.createLinearGradient(middle - 14, 0, middle + 14, 0);
      shell.addColorStop(0, METAL.shell);
      shell.addColorStop(1, METAL.shade);
      plate(context, mast, shell);
      context.lineWidth = 3;
      context.strokeStyle = METAL.dark;
      context.stroke(rungs);
      plate(context, head, METAL.trim);
      plate(context, box, METAL.shade);
      context.fillStyle = METAL.dark;
      context.fillRect(middle - 13, height - 18, 26, 4);
    },
  });
}

/** The hub, with or without its three blades. */
function addWheel(kit: ArtKit, hasBlades: boolean): Figure {
  const middle = WHEEL / 2;
  const nose = new Path2D();
  nose.arc(middle, middle, 9, 0, Math.PI * 2);
  const arms = new Path2D();
  const blades = new Path2D();
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * 360;
    const place = new DOMMatrix().translate(middle, middle).rotate(angle);
    if (hasBlades) blades.addPath(bladeShape(), place.translate(0, -10));
    const stub = new Path2D();
    stub.roundRect(-3.5, -20, 7, 18, 2);
    arms.addPath(stub, new DOMMatrix().translate(middle, middle).rotate(angle));
  }
  const outline = new Path2D();
  for (const part of [arms, blades, nose]) outline.addPath(part);
  return new Figure(kit, {
    width: WHEEL,
    height: WHEEL,
    depth: DEPTH.targets + 1,
    outline,
    draw: (context) => {
      plate(context, arms, METAL.shade);
      if (hasBlades) plate(context, blades, METAL.shell);
      plate(context, nose, METAL.trim);
    },
  });
}
