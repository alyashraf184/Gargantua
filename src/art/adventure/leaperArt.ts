import type Phaser from 'phaser';
import { LEAPER } from '../../config/adventureTuning';
import type { Leaper } from '../../logic/adventure/leaper';
import { canSee } from '../../view';
import { createGlow } from '../glow';
import { DEPTH, type ArtKit, type Moment } from '../kit';
import { Figure } from './figure';
import type { CreatureLook } from './looks';
import { MoodSigns } from './moodSigns';

const BODY = { width: 56, height: 40 };
const DROPS = 6;

/** A fish made of cooled lava. It jumps out of the melt and falls back in. */
export class LeaperArt {
  private readonly body: Figure;
  private readonly glow: Phaser.GameObjects.Image;
  private readonly drops: readonly Phaser.GameObjects.Image[];
  private readonly signs: MoodSigns;
  private turn = 0;

  constructor(
    private readonly kit: ArtKit,
    private readonly leaper: Leaper,
    look: CreatureLook,
  ) {
    const { scene, stage } = kit;
    const light = Number.parseInt(look.light.slice(1), 16);
    // Behind the land, so that it really comes up out of its pool.
    const depth = DEPTH.land - 1;
    this.glow = stage.addPainted(createGlow(scene, light).setDisplaySize(120, 120), depth - 1);
    this.body = addBody(kit, look, depth);
    this.drops = Array.from({ length: DROPS }, () => stage.addPainted(createGlow(scene, light), DEPTH.targets + 1));
    this.signs = new MoodSigns(kit);
  }

  update(moment: Moment): void {
    const { seconds, time } = moment;
    const { leaper, kit } = this;
    const { x, y, surface, mood, since } = leaper;
    const isInView = canSee(moment, x, 100);
    const isWarning = isInView && mood === 'warning';
    const isOut = isInView && (mood === 'leaping' || mood === 'stunned');
    this.signs.update(x, (isOut ? y : surface) - 20, time, isWarning, isInView ? leaper.stunnedFor : 0);
    this.glow.setVisible(isOut).setPosition(x, y).setAlpha(mood === 'stunned' ? 0.2 : 0.55);

    // It looks up while it rises, and dives back head first.
    const speed = -LEAPER.leapSpeed + LEAPER.gravity * since;
    const goal = mood === 'stunned' ? Math.PI : speed < 0 ? -Math.PI / 2 : Math.PI / 2;
    this.turn += (goal - this.turn) * (1 - Math.exp(-(mood === 'leaping' ? 9 : 14) * seconds));
    if (mood === 'hidden' || mood === 'warning') this.turn = -Math.PI / 2;
    if (isOut) this.body.place({ x, y, turn: this.turn, scaleY: Math.abs(this.turn) > Math.PI * 0.75 ? 1 : 0.95 });
    else this.body.hide();

    const isStill = kit.isStill();
    this.drops.forEach((drop, i) => {
      const hop = isStill ? 0.4 : (time * 2.4 + i / DROPS) % 1;
      const size = 12 + 10 * (1 - hop);
      drop
        .setVisible(isWarning)
        .setPosition(x + Math.sin(i * 2.6) * 18, surface - Math.sin(hop * Math.PI) * (14 + since * 30))
        .setDisplaySize(size, size);
    });
  }
}

/** It looks to the right when it is not turned. */
function addBody(kit: ArtKit, look: CreatureLook, depth: number): Figure {
  const { width, height } = BODY;
  const shape = (share: number): Path2D => {
    const at = (x: number, y: number): [number, number] => [30 + (x - 30) * share, 20 + (y - 20) * share];
    const path = new Path2D();
    path.moveTo(...at(53, 20));
    path.bezierCurveTo(...at(46, 5), ...at(26, 4), ...at(14, 17));
    path.lineTo(...at(3, 7));
    path.quadraticCurveTo(...at(8, 20), ...at(3, 33));
    path.lineTo(...at(14, 23));
    path.bezierCurveTo(...at(26, 36), ...at(46, 35), ...at(53, 20));
    path.closePath();
    return path;
  };
  const fin = new Path2D();
  fin.moveTo(34, 9);
  fin.quadraticCurveTo(28, -1, 18, 3);
  fin.lineTo(23, 11);
  const outline = new Path2D();
  outline.addPath(fin);
  outline.addPath(shape(1));
  return new Figure(kit, {
    width,
    height,
    pivot: { x: 30, y: 20 },
    depth,
    outline,
    net: shape(0.55),
    draw: (context) => {
      context.lineJoin = 'round';
      context.lineWidth = 4.5;
      context.strokeStyle = look.outline;
      context.stroke(fin);
      context.fillStyle = look.shell[3] ?? look.shine;
      context.fill(fin);
      context.stroke(shape(1));
      look.shell.forEach((color, i) => {
        context.fillStyle = color;
        context.fill(shape(1 - (i / look.shell.length) * 0.86));
      });
      context.lineWidth = 1.2;
      context.strokeStyle = look.light;
      context.stroke(shape(0.9));
      context.beginPath();
      context.arc(43, 16, 4, 0, Math.PI * 2);
      context.fillStyle = look.light;
      context.fill();
      context.lineWidth = 1.4;
      context.strokeStyle = look.outline;
      context.stroke();
      context.beginPath();
      context.arc(44, 16, 1.6, 0, Math.PI * 2);
      context.fillStyle = look.outline;
      context.fill();
    },
  });
}
