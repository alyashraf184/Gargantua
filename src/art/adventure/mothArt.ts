import type Phaser from 'phaser';
import type { Moth } from '../../logic/adventure/moth';
import { canSee } from '../../view';
import { createGlow } from '../glow';
import { DEPTH, type ArtKit, type Moment } from '../kit';
import { MoodSigns } from './moodSigns';
import { Figure } from './figure';
import type { CreatureLook } from './looks';

const WING = { width: 62, height: 50 };
const BODY = { width: 54, height: 40 };

/** Two wings like slices of agate, a round body, and a lamp that gets brighter. */
export class MothArt {
  private readonly wings: readonly [far: Figure, near: Figure];
  private readonly body: Figure;
  private readonly lamp: Phaser.GameObjects.Image;
  private readonly signs: MoodSigns;
  private flap = 0;
  private turn = 0;

  constructor(
    private readonly kit: ArtKit,
    private readonly moth: Moth,
    look: CreatureLook,
    /** Should an arrow show that somebody can jump on it? */
    private readonly invites: () => boolean = () => false,
  ) {
    const depth = DEPTH.explorer + 4;
    this.lamp = kit.stage.addPainted(
      createGlow(kit.scene, Number.parseInt(look.light.slice(1), 16)),
      depth - 1,
    );
    this.wings = [addWing(kit, look, depth), addWing(kit, look, depth + 2)];
    this.body = addBody(kit, look, depth + 1);
    this.signs = new MoodSigns(kit);
    this.flap = moth.x;
  }

  update(moment: Moment): void {
    const { seconds, time } = moment;
    const { moth, kit } = this;
    const { x, y, facing, mood, since } = moth;
    const isInView = canSee(moment, x, 120);
    this.lamp.setVisible(isInView);
    this.signs.update(x, y - 18, time, isInView && mood === 'aiming', isInView ? moth.stunnedFor : 0, this.invites() ? x : undefined);
    if (!isInView) {
      for (const part of [...this.wings, this.body]) part.hide();
      return;
    }

    const isStunned = mood === 'stunned';
    const pace = { circling: 9, returning: 12, aiming: 30, diving: 15, stunned: 1.2, carrying: 26 }[mood];
    if (!kit.isStill()) this.flap += seconds * pace;
    const beat = Math.sin(this.flap);
    const goal = mood === 'diving' ? 0.45 : isStunned ? Math.PI : 0;
    this.turn += (goal - this.turn) * (1 - Math.exp(-10 * seconds));

    // The wings beat by getting flat and tall again.
    const open = isStunned ? 0.4 + beat * 0.06 : 0.62 + beat * 0.38;
    const wing = { x: x - facing * 2, y: y - 5, turn: this.turn * facing };
    this.wings[0].place({ ...wing, x: wing.x + facing * 5, scaleX: facing * 0.9, scaleY: open * 0.9, alpha: 0.85 });
    this.wings[1].place({ ...wing, scaleX: facing, scaleY: open });
    this.body.place({ x, y, turn: this.turn * facing, scaleX: facing });

    const excitement = mood === 'aiming' ? Math.min(1, since) : mood === 'diving' ? 1 : mood === 'carrying' ? 0.6 : 0;
    const size = 90 + excitement * 90;
    this.lamp
      .setPosition(x + facing * 10, y)
      .setDisplaySize(size, size)
      .setAlpha(isStunned ? 0.12 : 0.35 + excitement * 0.5);
  }
}

/** The wing grows up from its lower front corner. */
function addWing(kit: ArtKit, look: CreatureLook, depth: number): Figure {
  const { width, height } = WING;
  const foot = { x: width - 14, y: height - 4 };
  const shape = (share: number): Path2D => {
    const at = (x: number, y: number): [number, number] => [
      foot.x + (x - foot.x) * share,
      foot.y + (y - foot.y) * share,
    ];
    const path = new Path2D();
    path.moveTo(...at(foot.x, foot.y));
    path.bezierCurveTo(...at(width + 2, 14), ...at(width - 14, 0), ...at(width - 26, 3));
    path.bezierCurveTo(...at(8, 4), ...at(0, 20), ...at(6, 28));
    path.bezierCurveTo(...at(10, 42), ...at(30, 46), ...at(foot.x, foot.y));
    path.closePath();
    return path;
  };
  const net = new Path2D();
  net.addPath(shape(0.66));
  net.addPath(shape(0.34));
  return new Figure(kit, {
    width,
    height,
    pivot: foot,
    depth,
    outline: shape(1),
    net,
    draw: (context) => {
      context.lineJoin = 'round';
      context.lineWidth = 3;
      context.strokeStyle = look.outline;
      context.stroke(shape(1));
      const bands = [...look.shell].reverse();
      bands.forEach((color, i) => {
        context.fillStyle = color;
        context.fill(shape(1 - (i / bands.length) * 0.9));
      });
      context.lineWidth = 1.4;
      context.strokeStyle = look.shine;
      context.stroke(shape(0.97));
    },
  });
}

function addBody(kit: ArtKit, look: CreatureLook, depth: number): Figure {
  const { width, height } = BODY;
  const middle = { x: width / 2 - 3, y: height / 2 + 3 };
  const fur = new Path2D();
  fur.ellipse(middle.x, middle.y, 15, 11, 0.12, 0, Math.PI * 2);
  const feelers = new Path2D();
  feelers.moveTo(middle.x + 8, middle.y - 8);
  feelers.quadraticCurveTo(middle.x + 12, middle.y - 20, middle.x + 23, middle.y - 18);
  feelers.moveTo(middle.x + 11, middle.y - 6);
  feelers.quadraticCurveTo(middle.x + 19, middle.y - 14, middle.x + 26, middle.y - 9);
  const outline = new Path2D();
  outline.addPath(fur);
  outline.addPath(feelers);
  return new Figure(kit, {
    width,
    height,
    pivot: middle,
    depth,
    outline,
    draw: (context) => {
      context.lineCap = 'round';
      context.lineWidth = 2.2;
      context.strokeStyle = look.outline;
      context.stroke(feelers);
      context.lineWidth = 3;
      context.stroke(fur);
      look.shell.slice(0, 4).forEach((color, i) => {
        context.beginPath();
        context.ellipse(middle.x - i * 1.6, middle.y + i * 0.6, 15 - i * 3.4, 11 - i * 2.3, 0.12, 0, Math.PI * 2);
        context.fillStyle = color;
        context.fill();
      });
      for (const [dx, dy, size] of [[9, -2.5, 4.4], [12.5, 2.4, 2.4]] as const) {
        context.beginPath();
        context.arc(middle.x + dx, middle.y + dy, size, 0, Math.PI * 2);
        context.fillStyle = look.light;
        context.fill();
        context.lineWidth = 1.4;
        context.strokeStyle = look.outline;
        context.stroke();
      }
      context.beginPath();
      context.arc(middle.x + 10.4, middle.y - 2.2, 1.7, 0, Math.PI * 2);
      context.fillStyle = look.outline;
      context.fill();
    },
  });
}
