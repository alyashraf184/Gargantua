import type Phaser from 'phaser';
import { createGlow } from '../glow';
import { DEPTH, type ArtKit, type Moment } from '../kit';
import { METAL, plate, polygon } from '../props';
import { Figure } from './figure';
import { addBell } from './items';
import { BROKEN_LAMP, light, type Machine } from './machines';

const TOWER = { width: 172, height: 226 };
/** Where the three bells hang, measured from the middle of the foot. The one in the middle is the largest. */
const HOOKS = [
  { x: -37, y: 152, size: 0.8, late: 0.9 },
  { x: 0, y: 160, size: 1.12, late: 0 },
  { x: 37, y: 152, size: 0.64, late: 1.9 },
] as const;

/** A small tower for three bells. Somebody has taken them, and now only the hooks are left. */
export class BellTower implements Machine {
  isWorking = false;
  private readonly frame: Figure;
  private readonly bells: readonly Figure[];
  private readonly lamp: Phaser.GameObjects.Image;
  private readonly halo: Phaser.GameObjects.Image;
  /** How strongly the bells swing. They need a moment to get going. */
  private swing = 0;

  constructor(
    private readonly kit: ArtKit,
    private readonly x: number,
    private readonly y: number,
  ) {
    const { scene, stage } = kit;
    this.halo = stage.addPainted(createGlow(scene, 0xffe2a0).setDisplaySize(260, 220), DEPTH.targets - 1);
    this.bells = HOOKS.map(() => addBell(kit, { depth: DEPTH.targets + 1, hangsFrom: 'top' }));
    this.frame = addFrame(kit);
    this.lamp = stage.addPainted(createGlow(scene, BROKEN_LAMP), DEPTH.targets + 2);
  }

  update({ seconds, time }: Moment): void {
    const { x, y, kit, isWorking } = this;
    const isStill = kit.isStill();
    this.swing += ((isWorking && !isStill ? 1 : 0) - this.swing) * (1 - Math.exp(-1.2 * seconds));
    this.frame.place({ x, y: y + 6 });
    this.bells.forEach((bell, i) => {
      const { x: across, y: up, size, late } = HOOKS[i];
      if (!isWorking) {
        bell.hide();
        return;
      }
      // Small bells swing faster than big ones.
      const turn = Math.sin(time * (2.1 / Math.sqrt(size)) - late) * 0.34 * this.swing;
      bell.place({ x: x + across, y: y - up, turn, scaleX: size, scaleY: size });
    });
    this.halo.setVisible(isWorking).setPosition(x, y - 130).setAlpha(0.32);
    light(this.lamp.setPosition(x, y - 26), isWorking, time, isStill);
  }
}

function addFrame(kit: ArtKit): Figure {
  const { width, height } = TOWER;
  const middle = width / 2;
  const foot = height - 6;
  const base = polygon([[middle - 76, foot], [middle - 66, foot - 22], [middle + 66, foot - 22], [middle + 76, foot]]);
  const posts = new Path2D();
  for (const side of [-1, 1]) {
    posts.addPath(
      polygon([
        [middle + side * 64, foot - 20], [middle + side * 57, 62], [middle + side * 70, 62], [middle + side * 78 * 0.96, foot - 20],
      ]),
    );
  }
  const beam = new Path2D();
  beam.roundRect(middle - 76, 50, 152, 14, 5);
  const roof = new Path2D();
  roof.moveTo(middle - 86, 52);
  roof.quadraticCurveTo(middle - 40, 42, middle, 10);
  roof.quadraticCurveTo(middle + 40, 42, middle + 86, 52);
  roof.closePath();
  const tip = new Path2D();
  tip.arc(middle, 9, 5, 0, Math.PI * 2);
  const hooks = new Path2D();
  for (const { x, y } of HOOKS) {
    hooks.moveTo(middle + x, 63);
    hooks.lineTo(middle + x, foot - y);
  }
  const screen = new Path2D();
  screen.roundRect(middle - 15, foot - 32, 30, 20, 4);
  const outline = new Path2D();
  for (const part of [base, posts, beam, roof, tip]) outline.addPath(part);
  return new Figure(kit, {
    width,
    height,
    pivot: { x: middle, y: foot },
    depth: DEPTH.targets,
    outline,
    net: hooks,
    // Behind its open middle you can see the sky, also in Reality View.
    isHollow: true,
    draw: (context) => {
      const shell = context.createLinearGradient(0, 50, 0, foot);
      shell.addColorStop(0, '#fff6ea');
      shell.addColorStop(1, '#e6bfb4');
      plate(context, posts, shell);
      plate(context, base, METAL.shade);
      plate(context, screen, METAL.dark);
      context.lineCap = 'round';
      context.lineWidth = 4;
      context.strokeStyle = METAL.outline;
      context.stroke(hooks);
      const tiles = context.createLinearGradient(0, 10, 0, 54);
      tiles.addColorStop(0, '#ff9f8c');
      tiles.addColorStop(1, '#c9506a');
      plate(context, roof, tiles);
      context.save();
      context.clip(roof);
      context.lineWidth = 2;
      context.globalAlpha = 0.4;
      for (let row = 0; row < 3; row++) {
        context.beginPath();
        context.moveTo(0, 30 + row * 11);
        context.quadraticCurveTo(middle, 20 + row * 11, width, 30 + row * 11);
        context.stroke();
      }
      context.restore();
      plate(context, beam, METAL.trim);
      plate(context, tip, METAL.lamp);
    },
  });
}
