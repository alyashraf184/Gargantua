import type Phaser from 'phaser';
import { createGlow } from '../glow';
import { DEPTH, type ArtKit, type Living, type Moment } from '../kit';
import { METAL, plate, polygon, rod } from '../props';
import { Figure } from './figure';

export const LAMP = 0x8ff5e2;
export const BROKEN_LAMP = 0xff6a4a;

/** One machine of a mission. It wakes up once nothing is left to do on it. */
export interface Machine extends Living {
  isWorking: boolean;
}

/** Broken lamps blink slowly. Repaired ones shine calmly. */
export function light(lamp: Phaser.GameObjects.Image, isWorking: boolean, time: number, isStill: boolean): void {
  const blink = isStill ? 0.7 : 0.35 + 0.65 * Math.max(0, Math.sin(time * 2.6));
  lamp
    .setTint(isWorking ? LAMP : BROKEN_LAMP)
    .setDisplaySize(62, 62)
    .setAlpha(isWorking ? 0.85 : blink);
}

/** A little house on legs with a dish, a wind wheel and a screen. */
export class WeatherStation implements Machine {
  isWorking = false;
  private readonly body: Figure;
  private readonly screen: Figure;
  private readonly dish: Figure;
  private readonly lamp: Phaser.GameObjects.Image;

  constructor(
    private readonly kit: ArtKit,
    private readonly x: number,
    private readonly y: number,
  ) {
    this.body = addStation(kit);
    this.dish = addDish(kit, 44, DEPTH.targets + 1);
    const { scene, stage } = kit;
    const screen = new Path2D();
    screen.roundRect(3, 3, 34, 22, 4);
    const line = polygon([[7, 17], [13, 12], [18, 18], [24, 8], [33, 14]], false);
    this.screen = new Figure(kit, {
      width: 40,
      height: 28,
      depth: DEPTH.targets + 1,
      outline: screen,
      net: line,
      draw: (context) => {
        plate(context, screen, '#0f4a50');
        context.lineWidth = 2;
        context.strokeStyle = METAL.lamp;
        context.stroke(line);
      },
    });
    this.lamp = stage.addPainted(createGlow(scene, BROKEN_LAMP), DEPTH.targets + 2);
  }

  update({ time }: Moment): void {
    const { x, y, isWorking } = this;
    const isStill = this.kit.isStill();
    this.body.place({ x, y: y + 4 });
    const turn = isWorking ? -0.5 + (isStill ? 0 : Math.sin(time * 0.6) * 0.25) : 0.75;
    this.dish.place({ x: x + 30, y: y - 104, turn });
    if (isWorking) this.screen.place({ x: x - 12, y: y - 62 });
    else this.screen.hide();
    light(this.lamp.setPosition(x - 41, y - 98), isWorking, time, isStill);
  }
}

/** A tall mast with a large dish. Folded at first, and open once it works. */
export class Antenna implements Machine {
  isWorking = false;
  private readonly mast: Figure;
  private readonly dish: Figure;
  private readonly lamp: Phaser.GameObjects.Image;
  private readonly waves: readonly Phaser.GameObjects.Image[];
  private open = 0;

  constructor(
    private readonly kit: ArtKit,
    private readonly x: number,
    private readonly y: number,
  ) {
    const { scene, stage, pictures } = kit;
    this.mast = addMast(kit);
    this.dish = addDish(kit, 74, DEPTH.targets + 1);
    this.lamp = stage.addPainted(createGlow(scene, BROKEN_LAMP), DEPTH.targets + 2);
    const ring = pictures.paint(120, 120, (context) => {
      context.beginPath();
      context.arc(60, 60, 55, -Math.PI * 0.72, -Math.PI * 0.28);
      context.lineCap = 'round';
      context.lineWidth = 4;
      context.strokeStyle = METAL.lamp;
      context.stroke();
    });
    this.waves = [0, 1, 2].map(() => stage.addPainted(scene.add.image(0, 0, ring), DEPTH.targets + 1));
  }

  update({ seconds, time }: Moment): void {
    const { x, y, isWorking, kit } = this;
    const isStill = kit.isStill();
    this.open += (Number(isWorking) - this.open) * (isStill ? 1 : 1 - Math.exp(-2.4 * seconds));
    this.mast.place({ x, y: y + 4 });
    this.dish.place({ x, y: y - 168, turn: 1.45 * (1 - this.open), scaleY: 0.35 + 0.65 * this.open });
    light(this.lamp.setPosition(x, y - 128), isWorking, time, isStill);
    this.waves.forEach((wave, i) => {
      const t = isStill ? (i + 1) / 4 : (time * 0.45 + i / 3) % 1;
      wave
        .setVisible(isWorking)
        .setPosition(x, y - 176)
        .setScale(0.5 + t * 1.7)
        .setAlpha((1 - t) * 0.8 * this.open);
    });
  }
}

function addStation(kit: ArtKit): Figure {
  const width = 150;
  const height = 150;
  const legs = [[[46, 98], [32, 146]], [[75, 100], [75, 148]], [[104, 98], [118, 146]]] as const;
  const house = new Path2D();
  house.roundRect(30, 60, 90, 44, 9);
  const roof = polygon([[24, 62], [38, 44], [112, 44], [126, 62]]);
  const panel = polygon([[2, 84], [28, 66], [28, 76], [6, 94]]);
  const mast = polygon([[34, 46], [34, 52]], false);
  const outline = new Path2D();
  for (const part of [house, roof, panel, mast, ...legs.map((leg) => polygon(leg, false))]) outline.addPath(part);
  return new Figure(kit, {
    width,
    height,
    pivot: { x: 75, y: height - 2 },
    depth: DEPTH.targets,
    outline,
    draw: (context) => {
      for (const [from, to] of legs) {
        rod(context, { x: from[0], y: from[1] }, { x: to[0], y: to[1] }, 4, METAL.shade);
      }
      rod(context, { x: 105, y: 46 }, { x: 105, y: 38 }, 4, METAL.shade);
      rod(context, { x: 34, y: 60 }, { x: 34, y: 47 }, 3, METAL.shade);
      plate(context, panel, '#35568a');
      const shell = context.createLinearGradient(30, 60, 60, 106);
      shell.addColorStop(0, METAL.shell);
      shell.addColorStop(1, METAL.shade);
      plate(context, house, shell);
      plate(context, roof, METAL.trim);
      const screen = new Path2D();
      screen.roundRect(46, 73, 34, 22, 4);
      plate(context, screen, METAL.glass);
      context.fillStyle = METAL.dark;
      for (const y of [74, 82, 90]) context.fillRect(92, y, 18, 4);
      const lamp = new Path2D();
      lamp.arc(34, 46, 5, 0, Math.PI * 2);
      plate(context, lamp, METAL.shell);
    },
  });
}

function addMast(kit: ArtKit): Figure {
  const width = 90;
  const height = 176;
  const left = polygon([[14, 172], [41, 8]], false);
  const right = polygon([[76, 172], [49, 8]], false);
  const rungs = new Path2D();
  for (let i = 0; i < 5; i++) {
    const t = 0.1 + i * 0.18;
    const next = t + 0.18;
    rungs.moveTo(14 + 27 * t, 172 - 164 * t);
    rungs.lineTo(76 - 27 * next, 172 - 164 * next);
    rungs.moveTo(76 - 27 * t, 172 - 164 * t);
    rungs.lineTo(14 + 27 * next, 172 - 164 * next);
  }
  const box = new Path2D();
  box.roundRect(28, 128, 34, 30, 5);
  const outline = new Path2D();
  for (const part of [left, right, box]) outline.addPath(part);
  return new Figure(kit, {
    width,
    height,
    pivot: { x: width / 2, y: height - 4 },
    depth: DEPTH.targets,
    outline,
    net: rungs,
    draw: (context) => {
      context.lineCap = 'round';
      for (const [line, color] of [[5, METAL.outline], [2.4, METAL.shade]] as const) {
        context.lineWidth = line;
        context.strokeStyle = color;
        context.stroke(rungs);
      }
      rod(context, { x: 14, y: 172 }, { x: 41, y: 8 }, 4.5, METAL.shell);
      rod(context, { x: 76, y: 172 }, { x: 49, y: 8 }, 4.5, METAL.shade);
      plate(context, box, METAL.trim);
      context.fillStyle = METAL.dark;
      context.fillRect(35, 136, 20, 4);
      context.fillRect(35, 145, 20, 4);
    },
  });
}

/** A dish that looks straight up when it is not turned. */
export function addDish(kit: ArtKit, size: number, depth: number): Figure {
  const height = size * 0.62;
  const bowl = new Path2D();
  bowl.moveTo(3, 8);
  bowl.quadraticCurveTo(size / 2, height * 1.35, size - 3, 8);
  bowl.quadraticCurveTo(size / 2, 18, 3, 8);
  bowl.closePath();
  const tip = polygon([[size * 0.36, height * 0.5], [size / 2, 3], [size * 0.64, height * 0.5]], false);
  const outline = new Path2D();
  outline.addPath(bowl);
  outline.addPath(tip);
  return new Figure(kit, {
    width: size,
    height,
    pivot: { x: size / 2, y: height * 0.72 },
    depth,
    outline,
    draw: (context) => {
      context.lineWidth = 2.6;
      context.strokeStyle = METAL.outline;
      context.stroke(tip);
      const shell = context.createLinearGradient(0, 0, size, height);
      shell.addColorStop(0, METAL.shell);
      shell.addColorStop(1, METAL.shade);
      plate(context, bowl, shell);
      const knob = new Path2D();
      knob.arc(size / 2, 5, 3.4, 0, Math.PI * 2);
      plate(context, knob, METAL.trim);
    },
  });
}
