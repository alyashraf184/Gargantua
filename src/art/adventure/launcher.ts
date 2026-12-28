import type Phaser from 'phaser';
import { createGlow } from '../glow';
import { DEPTH, type ArtKit, type Moment } from '../kit';
import { METAL, plate, polygon, rod } from '../props';
import { Figure } from './figure';
import { BROKEN_LAMP, light, type Machine } from './machines';

const SIZE = { width: 128, height: 124 };
/** Where the arm turns, from the ground up. */
const JOINT = 62;
const ARM = 78;

/** A catapult for a folded sail. Its arm lies down at first, and flies up when it is used. */
export class Launcher implements Machine {
  isWorking = false;
  private readonly frame: Figure;
  private readonly arm: Figure;
  private readonly lamp: Phaser.GameObjects.Image;
  /** How far the arm has flown up, from 0 to 1. */
  private thrown = 0;

  constructor(
    private readonly kit: ArtKit,
    private readonly x: number,
    private readonly y: number,
  ) {
    this.arm = addArm(kit);
    this.frame = addFrame(kit);
    this.lamp = kit.stage.addPainted(createGlow(kit.scene, BROKEN_LAMP), DEPTH.targets + 3);
  }

  update({ seconds, time }: Moment): void {
    const { x, y, kit, isWorking } = this;
    const isStill = kit.isStill();
    this.thrown += (Number(isWorking) - this.thrown) * (isStill ? 1 : 1 - Math.exp(-7 * seconds));
    this.arm.place({ x, y: y - JOINT, turn: -1.25 + this.thrown * 1.95 });
    this.frame.place({ x, y: y + 4 });
    light(this.lamp.setPosition(x + 38, y - 36), isWorking, time, isStill);
  }
}

function addFrame(kit: ArtKit): Figure {
  const { width, height } = SIZE;
  const middle = width / 2;
  const foot = height - 6;
  const joint = foot - JOINT;
  const legs = [[[middle, joint], [middle - 34, foot]], [[middle, joint], [middle + 26, foot]]] as const;
  const base = new Path2D();
  base.roundRect(middle - 50, foot - 12, 100, 16, 6);
  const box = new Path2D();
  box.roundRect(middle + 18, foot - 44, 38, 34, 6);
  const wheel = new Path2D();
  wheel.arc(middle, joint, 13, 0, Math.PI * 2);
  const outline = new Path2D();
  for (const part of [base, box, wheel, ...legs.map((leg) => polygon(leg, false))]) outline.addPath(part);
  return new Figure(kit, {
    width,
    height,
    pivot: { x: middle, y: foot },
    depth: DEPTH.targets + 2,
    outline,
    draw: (context) => {
      for (const [from, to] of legs) rod(context, { x: from[0], y: from[1] }, { x: to[0], y: to[1] }, 9, METAL.shade);
      plate(context, base, METAL.shell);
      plate(context, box, METAL.shade);
      plate(context, wheel, METAL.trim);
      context.fillStyle = METAL.dark;
      context.beginPath();
      context.arc(middle, joint, 4.5, 0, Math.PI * 2);
      context.fill();
      context.fillRect(middle + 25, foot - 20, 24, 4);
      for (let x = middle - 42; x < middle + 14; x += 12) context.fillRect(x, foot - 6, 6, 4);
    },
  });
}

/** The arm stands up in the picture. A basket for the sail sits on its end. */
function addArm(kit: ArtKit): Figure {
  const width = 54;
  const height = ARM + 34;
  const middle = width / 2;
  const foot = height - 24;
  const beam = polygon([[middle - 7, foot + 20], [middle - 4, 18], [middle + 4, 18], [middle + 7, foot + 20]]);
  const basket = new Path2D();
  basket.moveTo(middle - 22, 8);
  basket.quadraticCurveTo(middle, 36, middle + 22, 8);
  basket.closePath();
  const outline = new Path2D();
  outline.addPath(beam);
  outline.addPath(basket);
  return new Figure(kit, {
    width,
    height,
    pivot: { x: middle, y: foot },
    depth: DEPTH.targets + 1,
    outline,
    draw: (context) => {
      plate(context, beam, METAL.shell);
      context.fillStyle = METAL.trim;
      for (let y = 34; y < foot; y += 22) context.fillRect(middle - 4, y, 8, 6);
      plate(context, basket, METAL.shade);
    },
  });
}
