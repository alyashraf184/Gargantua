import type Phaser from 'phaser';
import { createGlow } from '../glow';
import { DEPTH, type ArtKit, type Moment } from '../kit';
import { METAL, plate, polygon, rod } from '../props';
import { Figure } from './figure';
import { BROKEN_LAMP, light, type Machine } from './machines';

/** An old telescope on a round base. Its tube hangs down until it has its mirrors back. */
export class Telescope implements Machine {
  isWorking = false;
  private readonly base: Figure;
  private readonly tube: Figure;
  private readonly lamp: Phaser.GameObjects.Image;
  private turn = 0.42;

  constructor(
    private readonly kit: ArtKit,
    private readonly x: number,
    private readonly y: number,
  ) {
    this.base = addTelescopeBase(kit);
    this.tube = addTube(kit);
    this.lamp = kit.stage.addPainted(createGlow(kit.scene, BROKEN_LAMP), DEPTH.targets + 2);
  }

  update({ seconds, time }: Moment): void {
    const { x, y, kit, isWorking } = this;
    const isStill = kit.isStill();
    const sway = isStill ? 0 : Math.sin(time * 0.35) * 0.16;
    const goal = isWorking ? -0.85 + sway : 0.42;
    this.turn += (goal - this.turn) * (isStill ? 1 : 1 - Math.exp(-1.6 * seconds));
    this.base.place({ x, y: y + 4 });
    this.tube.place({ x, y: y - 82, turn: this.turn });
    light(this.lamp.setPosition(x, y - 40), isWorking, time, isStill);
  }
}

/** A heavy pump with pipes. Its piston only moves once it has something cold to pump. */
export class Pump implements Machine {
  isWorking = false;
  private readonly body: Figure;
  private readonly piston: Figure;
  private readonly lamp: Phaser.GameObjects.Image;

  constructor(
    private readonly kit: ArtKit,
    private readonly x: number,
    private readonly y: number,
  ) {
    this.piston = addPiston(kit);
    this.body = addPumpBody(kit);
    this.lamp = kit.stage.addPainted(createGlow(kit.scene, BROKEN_LAMP), DEPTH.targets + 2);
  }

  update({ time }: Moment): void {
    const { x, y, kit, isWorking } = this;
    const isStill = kit.isStill();
    const stroke = isWorking && !isStill ? Math.sin(time * 5) * 9 : 0;
    this.piston.place({ x: x - 26, y: y - 74 + stroke });
    this.body.place({ x, y: y + 4 });
    light(this.lamp.setPosition(x + 28, y - 63), isWorking, time, isStill);
  }
}

function addTelescopeBase(kit: ArtKit): Figure {
  const width = 104;
  const height = 96;
  const foot = polygon([[14, 92], [26, 58], [78, 58], [90, 92]]);
  const fork = polygon([[34, 60], [42, 14], [50, 10], [54, 10], [62, 14], [70, 60]]);
  const door = new Path2D();
  door.roundRect(43, 66, 18, 26, 3);
  const outline = new Path2D();
  outline.addPath(foot);
  outline.addPath(fork);
  return new Figure(kit, {
    width,
    height,
    pivot: { x: width / 2, y: height - 4 },
    depth: DEPTH.targets,
    outline,
    net: door,
    draw: (context) => {
      plate(context, fork, METAL.shade);
      const shell = context.createLinearGradient(14, 58, 90, 92);
      shell.addColorStop(0, METAL.shell);
      shell.addColorStop(1, METAL.shade);
      plate(context, foot, shell);
      plate(context, door, METAL.dark);
      context.fillStyle = METAL.trim;
      context.fillRect(24, 59, 56, 5);
    },
  });
}

/** It points to the right when it is not turned. */
function addTube(kit: ArtKit): Figure {
  const width = 150;
  const height = 60;
  const tube = polygon([[20, 16], [112, 10], [112, 50], [20, 44]]);
  const rim = polygon([[110, 6], [122, 4], [122, 56], [110, 54]]);
  const eye = new Path2D();
  eye.roundRect(6, 22, 16, 16, 4);
  const rings = polygon([[48, 14], [48, 46]], false);
  rings.addPath(polygon([[80, 12], [80, 48]], false));
  const outline = new Path2D();
  for (const part of [tube, rim, eye]) outline.addPath(part);
  return new Figure(kit, {
    width,
    height,
    pivot: { x: 62, y: 30 },
    depth: DEPTH.targets + 1,
    outline,
    net: rings,
    draw: (context) => {
      plate(context, eye, METAL.dark);
      const shell = context.createLinearGradient(0, 10, 0, 50);
      shell.addColorStop(0, METAL.shell);
      shell.addColorStop(0.55, '#e4d3c8');
      shell.addColorStop(1, METAL.shade);
      plate(context, tube, shell);
      plate(context, rim, METAL.trim);
      context.lineWidth = 3;
      context.strokeStyle = METAL.trim;
      context.stroke(rings);
    },
  });
}

function addPumpBody(kit: ArtKit): Figure {
  const width = 136;
  const height = 92;
  const tank = new Path2D();
  tank.roundRect(62, 26, 56, 60, 12);
  const engine = new Path2D();
  engine.roundRect(22, 44, 44, 44, 6);
  const pipe = new Path2D();
  pipe.moveTo(118, 70);
  pipe.lineTo(130, 70);
  pipe.lineTo(130, 90);
  const dial = new Path2D();
  dial.arc(90, 50, 11, 0, Math.PI * 2);
  const outline = new Path2D();
  for (const part of [tank, engine, pipe]) outline.addPath(part);
  return new Figure(kit, {
    width,
    height,
    pivot: { x: width / 2, y: height - 4 },
    depth: DEPTH.targets + 1,
    outline,
    net: dial,
    draw: (context) => {
      for (const [line, color] of [[13, METAL.outline], [8, METAL.shade]] as const) {
        context.lineJoin = 'round';
        context.lineWidth = line;
        context.strokeStyle = color;
        context.stroke(pipe);
      }
      const cold = context.createLinearGradient(62, 0, 118, 0);
      cold.addColorStop(0, METAL.shell);
      cold.addColorStop(1, METAL.shade);
      plate(context, tank, cold);
      plate(context, engine, METAL.trim);
      plate(context, dial, '#fffaf0');
      rod(context, { x: 90, y: 50 }, { x: 96, y: 44 }, 1.6, '#b3261e');
      context.fillStyle = METAL.dark;
      for (const y of [56, 65, 74]) context.fillRect(30, y, 28, 4);
      context.fillStyle = METAL.trim;
      context.fillRect(64, 72, 52, 5);
    },
  });
}

function addPiston(kit: ArtKit): Figure {
  const width = 40;
  const height = 60;
  const rodShape = new Path2D();
  rodShape.roundRect(16, 12, 8, 46, 3);
  const head = new Path2D();
  head.roundRect(4, 4, 32, 12, 4);
  const outline = new Path2D();
  outline.addPath(rodShape);
  outline.addPath(head);
  return new Figure(kit, {
    width,
    height,
    depth: DEPTH.targets,
    outline,
    draw: (context) => {
      plate(context, rodShape, METAL.shade);
      plate(context, head, METAL.shell);
    },
  });
}
