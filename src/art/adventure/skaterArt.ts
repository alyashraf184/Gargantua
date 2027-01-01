import type { Skater } from '../../logic/adventure/skater';
import { canSee } from '../../view';
import { DEPTH, type ArtKit, type Moment } from '../kit';
import type { Puffs } from '../puffs';
import { Figure } from './figure';
import type { CreatureLook } from './looks';
import { MoodSigns } from './moodSigns';

const HEAD = { width: 34, height: 30 };
const FOOT = { width: 14, height: 14 };

/** A small animal with a round shell. When it slides, only the shell is left to see. */
export class SkaterArt {
  private readonly ball: Figure;
  private readonly head: Figure;
  private readonly feet: readonly Figure[];
  private readonly signs: MoodSigns;
  private untilPuff = 0;

  constructor(
    private readonly kit: ArtKit,
    private readonly skater: Skater,
    look: CreatureLook,
    private readonly puffs: Puffs,
  ) {
    const depth = DEPTH.explorer + 2;
    this.feet = [0, 1, 2].map(() => addFoot(kit, look, depth));
    this.head = addHead(kit, look, depth + 1);
    this.ball = addBall(kit, look, skater.size, depth + 2);
    this.signs = new MoodSigns(kit);
  }

  update(moment: Moment): void {
    const { seconds, time } = moment;
    const { skater, kit } = this;
    const { x, y, size, facing, mood, since } = skater;
    const isInView = canSee(moment, x, 120);
    this.signs.update(x, y - size, time, isInView && mood === 'aiming', isInView ? skater.stunnedFor : 0);
    if (!isInView) {
      for (const part of [this.ball, this.head, ...this.feet]) part.hide();
      return;
    }
    const isStill = kit.isStill();
    const isRolledUp = mood === 'sliding';
    const isOnItsBack = mood === 'stunned';
    const breath = isStill ? 0 : Math.sin(time * (mood === 'tired' ? 10 : 3)) * (mood === 'tired' ? 1.6 : 0.7);
    this.ball.place({
      x,
      y: y + (isRolledUp ? 0 : -3 + breath),
      turn: isRolledUp ? skater.rolled : 0,
      scaleX: isRolledUp ? 1 : facing,
      scaleY: isOnItsBack ? -1 : 1,
    });
    if (isRolledUp) {
      this.head.hide();
      this.feet.forEach((foot) => foot.hide());
      this.spray(seconds);
      return;
    }

    const isScraping = mood === 'aiming';
    const lean = isScraping ? 5 : mood === 'tired' ? 6 : 0;
    this.head.place({
      x: x + facing * (size + 3),
      y: y + (isOnItsBack ? -8 : 4) + lean + breath,
      scaleX: facing,
      scaleY: isOnItsBack ? -1 : 1,
    });
    this.feet.forEach((foot, i) => {
      const step = isStill || mood === 'tired' ? 0 : Math.sin(time * 5 + i * 2.1) * 3;
      const scrape = isScraping && i === 2 && !isStill ? Math.sin(since * 24) * 7 : 0;
      foot.place({
        x: x + facing * (i - 1) * 12 + (isScraping ? scrape : step),
        y: y + (isOnItsBack ? -size - 1 : size - 4),
        scaleY: isOnItsBack ? -1 : 1,
      });
    });
    if (isScraping) this.spray(seconds);
  }

  /** Snow flies up behind it. */
  private spray(seconds: number): void {
    this.untilPuff -= seconds;
    if (this.untilPuff > 0) return;
    this.untilPuff = 0.09;
    const { x, y, size, facing } = this.skater;
    this.puffs.burst(x - facing * size, y + size, 0.12);
  }
}

/** A shell like a cut stone: rings around a middle that is a little to the side. */
function addBall(kit: ArtKit, look: CreatureLook, radius: number, depth: number): Figure {
  const size = radius * 2 + 8;
  const middle = size / 2;
  const ring = (share: number): Path2D => {
    const path = new Path2D();
    path.arc(middle + radius * 0.16 * (1 - share), middle - radius * 0.1 * (1 - share), radius * share, 0, Math.PI * 2);
    return path;
  };
  const scales = new Path2D();
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2;
    scales.moveTo(middle + Math.cos(angle) * radius * 0.55, middle + Math.sin(angle) * radius * 0.55);
    scales.lineTo(middle + Math.cos(angle + 0.25) * radius * 0.97, middle + Math.sin(angle + 0.25) * radius * 0.97);
  }
  return new Figure(kit, {
    width: size,
    height: size,
    depth,
    outline: ring(1),
    net: scales,
    draw: (context) => {
      context.lineWidth = 3.4;
      context.strokeStyle = look.outline;
      context.stroke(ring(1));
      look.shell.forEach((color, i) => {
        context.fillStyle = color;
        context.fill(ring(1 - (i / look.shell.length) * 0.94));
      });
      context.lineCap = 'round';
      context.lineWidth = 1.8;
      context.globalAlpha = 0.6;
      context.strokeStyle = look.outline;
      context.stroke(scales);
      context.globalAlpha = 1;
      context.beginPath();
      context.arc(middle, middle, radius * 0.88, Math.PI * 1.05, Math.PI * 1.7);
      context.lineWidth = 2.2;
      context.strokeStyle = look.shine;
      context.stroke();
    },
  });
}

function addHead(kit: ArtKit, look: CreatureLook, depth: number): Figure {
  const { width, height } = HEAD;
  const face = new Path2D();
  face.moveTo(4, 9);
  face.quadraticCurveTo(12, 2, 21, 7);
  face.quadraticCurveTo(33, 13, 30, 20);
  face.quadraticCurveTo(20, 27, 6, 23);
  face.closePath();
  const ear = new Path2D();
  ear.ellipse(9, 7, 4, 6, -0.5, 0, Math.PI * 2);
  const outline = new Path2D();
  outline.addPath(face);
  outline.addPath(ear);
  return new Figure(kit, {
    width,
    height,
    pivot: { x: 12, y: 15 },
    depth,
    outline,
    draw: (context) => {
      context.lineWidth = 3;
      context.strokeStyle = look.outline;
      for (const part of [ear, face]) {
        context.stroke(part);
        context.fillStyle = look.shell[1] ?? look.shine;
        context.fill(part);
      }
      context.save();
      context.clip(face);
      context.fillStyle = look.shell[3] ?? look.shine;
      context.fillRect(0, 17, width, 12);
      context.restore();
      context.beginPath();
      context.arc(20, 13, 3.6, 0, Math.PI * 2);
      context.fillStyle = look.light;
      context.fill();
      context.lineWidth = 1.4;
      context.stroke();
      context.beginPath();
      context.arc(21, 13, 1.5, 0, Math.PI * 2);
      context.arc(30, 17, 1.8, 0, Math.PI * 2);
      context.fillStyle = look.outline;
      context.fill();
    },
  });
}

function addFoot(kit: ArtKit, look: CreatureLook, depth: number): Figure {
  const { width, height } = FOOT;
  const foot = new Path2D();
  foot.roundRect(2, 2, 10, 9, 4);
  return new Figure(kit, {
    width,
    height,
    depth,
    outline: foot,
    draw: (context) => {
      context.lineWidth = 2.6;
      context.strokeStyle = look.outline;
      context.stroke(foot);
      context.fillStyle = look.shell[5] ?? look.shine;
      context.fill(foot);
    },
  });
}
