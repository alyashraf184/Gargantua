import type Phaser from 'phaser';
import { Figure } from '../art/adventure/figure';
import { createGlow } from '../art/glow';
import { DEPTH, type PictureKit } from '../art/kit';
import { JELLY } from '../config/flightTuning';
import type { Jelly } from '../logic/flight/jellies';
import type { Point } from '../logic/lens';

/** More jellies than this never swim along at the same time. */
const MOST = 6;
const BELL = { width: 84, height: 66, pivot: { x: 42, y: 40 } };
const ARMS = { width: 72, height: 78, pivot: { x: 36, y: 4 } };
const HEART = { width: 26, height: 24 };
const HEARTS = 3;
/** They swim with the bell in front, along with the ship and a little upward. */
const HEADING = 1.12;

const COLORS = {
  outline: '#3b1450',
  bell: ['#c65aa8', '#ff9fc6', '#8a3f9c', '#ffd2e2', '#e87bb4', '#fff1d2'],
  arms: ['#ff9fc6', '#c65aa8', '#ffd2e2'],
  glow: 0xff8fd0,
} as const;

interface Swimmer {
  glow: Phaser.GameObjects.Image;
  arms: readonly [back: Figure, front: Figure];
  bell: Figure;
  happyBell: Figure;
  hearts: readonly Phaser.GameObjects.Image[];
}

/** Space jellies: soft, glowing, and very fond of warm engines. */
export class JellyArt {
  private readonly swimmers: readonly Swimmer[];

  constructor(private readonly kit: PictureKit) {
    const { scene, stage, pictures } = kit;
    const heart = pictures.paint(HEART.width, HEART.height, paintHeart);
    this.swimmers = Array.from({ length: MOST }, () => ({
      glow: stage.addPainted(createGlow(scene, COLORS.glow).setVisible(false), DEPTH.targets - 1),
      arms: [addArms(kit, 0), addArms(kit, 1)],
      bell: addBell(kit, false),
      happyBell: addBell(kit, true),
      hearts: Array.from({ length: HEARTS }, () =>
        stage.addPainted(scene.add.image(0, 0, heart).setVisible(false), DEPTH.air),
      ),
    }));
  }

  /**
   * @param scrollX left edge of the view
   * @param speed of the ship, in pixels per second
   * @param lead seconds since the last tick of the rules
   */
  update(jellies: readonly Jelly[], ship: Point, scrollX: number, speed: number, lead: number): void {
    this.swimmers.forEach((swimmer, i) => {
      const jelly = jellies[i];
      if (jelly) this.show(swimmer, jelly, ship, scrollX, speed * (1 - JELLY.swimsAlong) * lead);
      else hide(swimmer);
    });
  }

  private show(swimmer: Swimmer, jelly: Jelly, ship: Point, scrollX: number, ahead: number): void {
    const { glow, arms, bell, happyBell, hearts } = swimmer;
    const isStill = this.kit.isStill();
    const { age, isHappy, y } = jelly;
    const x = scrollX + jelly.x - ahead;
    // One stroke: quick together, and slowly open again.
    const beat = isStill ? 0.4 : (age * (isHappy ? 1.5 : 0.85)) % 1;
    const squeeze = beat < 0.3 ? Math.sin((beat / 0.3) * Math.PI) : 0;
    const wantsUp = isHappy ? jelly.y < ship.y : ship.y < jelly.y;
    const turn = HEADING + (wantsUp ? -0.34 : 0.34);

    const pose = { x, y, turn };
    const size = { scaleX: 1 - squeeze * 0.16, scaleY: 1 + squeeze * 0.12 };
    const [shown, hidden] = isHappy ? [happyBell, bell] : [bell, happyBell];
    shown.place({ ...pose, ...size });
    hidden.hide();
    arms.forEach((it, i) => {
      const sway = isStill ? 0 : Math.sin(age * 2.6 + i * 1.7) * 0.13;
      it.place({ ...pose, turn: turn + sway, scaleX: size.scaleX * 0.95, scaleY: 1 - squeeze * 0.22 + i * 0.08 });
    });
    glow
      .setVisible(true)
      .setPosition(x, y)
      .setDisplaySize(150 + squeeze * 26, 150 + squeeze * 26)
      .setAlpha(isHappy ? 0.75 : 0.48);
    hearts.forEach((it, i) => {
      const t = isStill ? 0.3 + i * 0.2 : (age * 0.9 + i / HEARTS) % 1;
      it.setVisible(isHappy)
        .setPosition(x + Math.sin(i * 2.4 + t * 5) * 16 + (i - 1) * 16, y - 26 - t * 48)
        .setScale(0.5 + 0.5 * Math.sin(t * Math.PI))
        .setAlpha(Math.sin(t * Math.PI));
    });
  }
}

function hide({ glow, arms, bell, happyBell, hearts }: Swimmer): void {
  for (const part of [...arms, bell, happyBell]) part.hide();
  for (const image of [glow, ...hearts]) image.setVisible(false);
}

/** A soft dome with a wavy hem. */
function dome(share: number): Path2D {
  const { x, y } = BELL.pivot;
  const [w, h] = [31 * share, 33 * share];
  const path = new Path2D();
  path.moveTo(x - w, y + 9 * share);
  path.bezierCurveTo(x - w, y - h * 1.12, x + w, y - h * 1.12, x + w, y + 9 * share);
  for (let i = 0; i < 4; i++) {
    const [from, to] = [x + w - (i * w) / 2, x + w - ((i + 1) * w) / 2];
    path.quadraticCurveTo((from + to) / 2, y + 19 * share, to, y + 9 * share);
  }
  path.closePath();
  return path;
}

function addBell(kit: PictureKit, isHappy: boolean): Figure {
  const { x, y } = BELL.pivot;
  return new Figure(kit, {
    ...BELL,
    depth: DEPTH.targets + 2,
    outline: dome(1),
    net: dome(0.6),
    draw: (context) => {
      context.lineCap = 'round';
      context.lineJoin = 'round';
      context.lineWidth = 3.4;
      context.strokeStyle = COLORS.outline;
      context.stroke(dome(1));
      COLORS.bell.forEach((color, i) => {
        context.globalAlpha = 0.94;
        context.fillStyle = color;
        context.fill(dome(1 - i * 0.155));
      });
      context.globalAlpha = 1;
      context.strokeStyle = 'rgba(255, 255, 255, 0.8)';
      context.lineWidth = 2.6;
      context.beginPath();
      context.arc(x, y + 4, 25, Math.PI * 1.12, Math.PI * 1.42);
      context.stroke();
      paintFace(context, x, y, isHappy);
    },
  });
}

/** The face is turned back, or a jelly that swims to the right would lie on its side. */
function paintFace(context: CanvasRenderingContext2D, x: number, y: number, isHappy: boolean): void {
  context.save();
  context.translate(x + 1, y - 4);
  context.rotate(-HEADING);
  context.strokeStyle = COLORS.outline;
  context.fillStyle = COLORS.outline;
  context.lineWidth = 2.4;
  for (const side of [-1, 1]) {
    context.beginPath();
    if (isHappy) context.arc(side * 7.5, 0, 3.6, Math.PI * 1.1, Math.PI * 1.9);
    else context.ellipse(side * 7.5, -1, 2.6, 3.5, 0, 0, Math.PI * 2);
    if (isHappy) context.stroke();
    else context.fill();
    context.save();
    context.globalAlpha = isHappy ? 0.55 : 0.28;
    context.fillStyle = '#f0457e';
    context.beginPath();
    context.ellipse(side * 12.5, 4.5, 3.4, 2.2, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }
  context.beginPath();
  context.arc(0, isHappy ? 2.5 : 3.5, isHappy ? 4 : 2.6, Math.PI * 0.15, Math.PI * 0.85);
  context.stroke();
  context.restore();
}

/** Wavy arms. @param side two pictures that swing against each other look alive. */
function addArms(kit: PictureKit, side: 0 | 1): Figure {
  const { x, y } = ARMS.pivot;
  const spread = side === 0 ? [-19, -4, 12] : [-12, 5, 19];
  const arms = spread.map((start, i) => {
    const path = new Path2D();
    const bend = (i % 2 === 0 ? 1 : -1) * (side === 0 ? 9 : -9);
    path.moveTo(x + start, y);
    path.bezierCurveTo(x + start + bend, y + 20, x + start - bend, y + 40, x + start * 0.8 + bend * 0.4, y + 58 + i * 5);
    return path;
  });
  const outline = new Path2D();
  for (const arm of arms) outline.addPath(arm);
  return new Figure(kit, {
    ...ARMS,
    depth: DEPTH.targets + (side === 0 ? 0 : 1),
    outline,
    draw: (context) => {
      context.lineCap = 'round';
      arms.forEach((arm, i) => {
        context.lineWidth = 7;
        context.strokeStyle = COLORS.outline;
        context.stroke(arm);
        context.lineWidth = 3.8;
        context.strokeStyle = COLORS.arms[(i + side) % COLORS.arms.length];
        context.stroke(arm);
      });
    },
  });
}

function paintHeart(context: CanvasRenderingContext2D): void {
  const middle = HEART.width / 2;
  context.beginPath();
  context.moveTo(middle, 21);
  context.bezierCurveTo(-3, 11, 3, 0, middle, 7);
  context.bezierCurveTo(HEART.width - 3, 0, HEART.width + 3, 11, middle, 21);
  context.closePath();
  context.lineJoin = 'round';
  context.lineWidth = 2.6;
  context.strokeStyle = COLORS.outline;
  context.stroke();
  context.fillStyle = '#ff86ac';
  context.fill();
}
