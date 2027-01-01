import type Phaser from 'phaser';
import { Figure } from '../art/adventure/figure';
import { MoodSigns } from '../art/adventure/moodSigns';
import { createGlow } from '../art/glow';
import { HONEST } from '../art/honest';
import { DEPTH, type PictureKit } from '../art/kit';
import { COMET } from '../config/flightTuning';
import { VIEW } from '../config/tuning';
import type { Comet } from '../logic/flight/comets';
import type { Point } from '../logic/lens';
import { makeRound } from './roundness';

/** More comets than this are never on their way at the same time. */
const MOST = 5;
/** The dashes of the warning line: one every so many pixels. They run toward the ship. */
const DASH = { every: 46, long: 26, speed: 230 };
const LINE_HEIGHT = 16;
/** The picture of the tail. The snowball sits at the pivot, close to its right end. */
const TAIL = { width: 380, height: 132, pivot: { x: 350, y: 66 } };
const HEAD = 52;

/** One comet with its warning line. */
interface Flyer {
  lines: readonly Phaser.GameObjects.Image[];
  sign: MoodSigns;
  tail: Figure;
  head: Figure;
  glow: Phaser.GameObjects.Image;
}

/**
 * Comets and the dashed lines that announce them.
 *
 * The light and the wind of a star blow the tail of a comet away from it. These
 * comets come from the direction of the star, so their tails fly in front.
 */
export class CometArt {
  private readonly flyers: readonly Flyer[];

  constructor(
    private readonly kit: PictureKit,
    private readonly star: () => Point,
  ) {
    this.flyers = Array.from({ length: MOST }, () => addFlyer(kit));
  }

  /**
   * @param distance how far the ship has come. Their places are measured from there
   * @param scrollX left edge of the view
   * @param lead seconds since the last tick of the rules
   */
  update(comets: readonly Comet[], distance: number, scrollX: number, lead: number, time: number): void {
    this.flyers.forEach((flyer, i) => {
      const comet = comets[i];
      this.showWarning(flyer, comet, scrollX, time);
      this.showComet(flyer, comet, distance, lead);
    });
  }

  private showWarning({ lines, sign }: Flyer, comet: Comet | undefined, scrollX: number, time: number): void {
    const isWarning = comet !== undefined && !comet.hasStarted;
    for (const line of lines) line.setVisible(isWarning);
    sign.update(scrollX + VIEW.width - 34, (comet?.y ?? 0) + 46, time, isWarning, 0);
    if (!isWarning) return;
    const isAiming = comet.age < COMET.aimSeconds;
    // While it aims, the dashes run. Then the line stands still, and it is thicker.
    const flow = this.kit.isStill() ? 0 : (Math.min(comet.age, COMET.aimSeconds) * DASH.speed) % DASH.every;
    const appears = Math.min(1, comet.age * 5);
    for (const line of lines) {
      line
        .setPosition(scrollX - flow, comet.y)
        .setScale(1, isAiming ? 1 : 1.7)
        .setAlpha(appears * (isAiming ? 0.62 : 1));
    }
  }

  private showComet({ tail, head, glow }: Flyer, comet: Comet | undefined, distance: number, lead: number): void {
    const isFlying = comet?.hasStarted ?? false;
    glow.setVisible(isFlying);
    if (!comet || !isFlying) {
      tail.hide();
      head.hide();
      return;
    }
    const x = distance + comet.x - COMET.speed * lead;
    const { y, age } = comet;
    // Away from the star also means a bit up or down.
    const turn = (this.star().y - y) / 1500;
    tail.place({ x, y, turn });
    head.place({ x, y, turn: this.kit.isStill() ? 0 : Math.sin(age * 5) * 0.35 });
    glow.setPosition(x, y);
  }
}

function addFlyer(kit: PictureKit): Flyer {
  const { scene, stage, pictures } = kit;
  const width = VIEW.width + DASH.every;
  const line = (color: string, edge: string): string =>
    pictures.paint(width, LINE_HEIGHT, (context) => paintLine(context, width, color, edge));
  const addLine = (name: string): Phaser.GameObjects.Image =>
    scene.add.image(0, 0, name).setOrigin(0, 0.5).setVisible(false);
  return {
    lines: [
      // Behind the ship, but in front of every rock.
      stage.addPainted(addLine(line('#fff0cf', 'rgba(24, 10, 30, 0.55)')), DEPTH.explorer - 2),
      stage.addHonest(addLine(line(HONEST.edge, 'rgba(0, 0, 0, 0)')), DEPTH.explorer - 2),
    ],
    sign: new MoodSigns(kit),
    tail: addTail(kit),
    head: addHead(kit),
    glow: stage.addPainted(createGlow(scene, 0xbfe6ff).setDisplaySize(210, 210).setAlpha(0.6), DEPTH.explorer - 2),
  };
}

/** Little arrows would be too much. A pointed end is enough to see the direction. */
function paintLine(context: CanvasRenderingContext2D, width: number, color: string, edge: string): void {
  const middle = LINE_HEIGHT / 2;
  for (let x = 6; x < width; x += DASH.every) {
    context.beginPath();
    context.moveTo(x, middle);
    context.lineTo(x + 8, middle - 3);
    context.lineTo(x + DASH.long, middle - 2);
    context.lineTo(x + DASH.long, middle + 2);
    context.lineTo(x + 8, middle + 3);
    context.closePath();
    context.lineJoin = 'round';
    context.lineWidth = 4;
    context.strokeStyle = edge;
    context.stroke();
    context.fillStyle = color;
    context.fill();
  }
}

/** Two tails, like many real comets: wide, pale dust and a thin line of blue gas. */
function addTail(kit: PictureKit): Figure {
  const { width, height, pivot } = TAIL;
  const { x, y } = pivot;
  const dust = new Path2D();
  dust.moveTo(x, y - 17);
  dust.bezierCurveTo(x - 120, y - 24, x - 240, y - 22, 4, y - 12);
  dust.lineTo(4, y + 62);
  dust.bezierCurveTo(x - 230, y + 46, x - 110, y + 28, x, y + 17);
  dust.closePath();
  const gas = new Path2D();
  gas.moveTo(x, y - 9);
  gas.lineTo(10, y - 40);
  gas.lineTo(10, y - 22);
  gas.lineTo(x, y + 7);
  gas.closePath();
  const outline = new Path2D();
  outline.addPath(dust);
  outline.addPath(gas);
  return new Figure(kit, {
    width,
    height,
    pivot,
    // Behind the ship. The tail comes first, and you still want to see where you are.
    depth: DEPTH.explorer - 2,
    outline,
    draw: (context) => {
      const fade = (shape: Path2D, color: string, solid: number): void => {
        const light = context.createLinearGradient(x, 0, 0, 0);
        // It gets thinner quickly at first, and then very slowly. So nobody can see where it ends.
        for (const [at, share] of [[0, 1], [0.2, 0.6], [0.45, 0.27], [0.7, 0.09], [0.88, 0.02], [1, 0]] as const) {
          light.addColorStop(at, `rgba(${color}, ${solid * share})`);
        }
        context.fillStyle = light;
        // Drawn again and again, a little softer each time, the edge disappears.
        for (const blur of [14, 6, 1]) {
          context.filter = `blur(${blur}px)`;
          context.globalAlpha = 0.45;
          context.fill(shape);
        }
        context.filter = 'none';
        context.globalAlpha = 1;
      };
      fade(dust, '236, 244, 255', 0.8);
      fade(gas, '120, 196, 255', 1);
    },
  });
}

/** A dirty snowball, banded like everything else in this game. */
function addHead(kit: PictureKit): Figure {
  const middle = HEAD / 2;
  const ball = (radius: number, wobble: number): Path2D => {
    const path = new Path2D();
    for (let i = 0; i <= 22; i++) {
      const angle = (i / 22) * Math.PI * 2;
      const reach = radius * (1 + 0.05 * Math.sin(angle * 3 + wobble) + 0.035 * Math.sin(angle * 5 + 1));
      path.lineTo(middle + Math.cos(angle) * reach, middle + Math.sin(angle) * reach);
    }
    path.closePath();
    return path;
  };
  const outline = ball(COMET.radius + 2, 0.4);
  return new Figure(kit, {
    width: HEAD,
    height: HEAD,
    depth: DEPTH.explorer + 3,
    outline,
    net: ball(COMET.radius * 0.55, 1.2),
    draw: (context) => {
      context.lineJoin = 'round';
      context.lineWidth = 3;
      context.strokeStyle = '#1d3a6b';
      context.stroke(outline);
      context.save();
      context.clip(outline);
      // Layers of ice that run across, one over the other.
      ['#f4fcff', '#8dc3e6', '#dff4ff', '#4f86b5', '#c9ecfb', '#7fb6dc', '#ffffff', '#6ba3cf'].forEach((color, i) => {
        const top = middle - COMET.radius - 4 + i * 6;
        context.beginPath();
        context.moveTo(0, top);
        context.bezierCurveTo(middle * 0.7, top + 7 - i, middle * 1.2, top - 6 + i, HEAD, top + 4);
        context.lineTo(HEAD, HEAD);
        context.lineTo(0, HEAD);
        context.closePath();
        context.fillStyle = color;
        context.fill();
      });
      context.restore();
      makeRound(context, middle, COMET.radius + 2, 0.6);
    },
  });
}
