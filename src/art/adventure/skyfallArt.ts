import type Phaser from 'phaser';
import { SKYFALL } from '../../config/adventureTuning';
import type { Tag } from '../../data/types';
import type { FallingRock, Skyfall } from '../../logic/adventure/skyfall';
import { createGlow } from '../glow';
import { DEPTH, type ArtKit, type Living, type Moment } from '../kit';
import type { Puffs } from '../puffs';
import { Figure } from './figure';
import type { CreatureLook } from './looks';

/** More than this many rocks are never in the air at once. */
const MOST = 5;
const ROCK = 52;
const MARK = { width: SKYFALL.reach * 2 + 26, height: 26 };
/** The rock comes in from up here, and from the side. */
const START = { x: 210, y: 620 };

interface Drawn {
  /** The same thing twice: once for imagined rocks, and once for those that could be real. */
  marks: readonly [imagined: Figure, real: Figure];
  rocks: readonly [imagined: Figure, real: Figure];
  tail: Phaser.GameObjects.Image;
}

/** Falling rocks: first a mark on the ground, then a glowing rock with a tail. */
export class SkyfallArt implements Living {
  private readonly drawn: readonly Drawn[];

  constructor(
    private readonly kit: ArtKit,
    private readonly skyfall: Skyfall,
    look: CreatureLook,
    private readonly puffs: Puffs,
    private readonly comesFrom: 'left' | 'right',
  ) {
    this.drawn = Array.from({ length: MOST }, () => ({
      marks: [addMark(kit, 'imagined'), addMark(kit, 'theory')],
      rocks: [addRock(kit, look, 'imagined'), addRock(kit, look, 'theory')],
      tail: kit.stage.addPainted(createGlow(kit.scene, 0xffa860).setVisible(false), DEPTH.explorer + 2),
    }));
  }

  update({ time }: Moment): void {
    this.drawn.forEach(({ marks, rocks, tail }, i) => {
      const it = this.skyfall.rocks[i];
      const kind = it?.isReal ? 1 : 0;
      for (const twins of [marks, rocks]) twins[1 - kind]?.hide();
      const [mark, rock] = [marks[kind], rocks[kind]];
      if (!it) {
        mark.hide();
        rock.hide();
        tail.setVisible(false);
        return;
      }
      this.placeMark(mark, it, time);
      const isFalling = it.left < SKYFALL.fallSeconds;
      tail.setVisible(isFalling);
      if (!isFalling) {
        rock.hide();
        return;
      }
      const away = it.left / SKYFALL.fallSeconds;
      const side = this.comesFrom === 'left' ? -1 : 1;
      const x = it.x + side * START.x * away;
      const y = it.y - ROCK * 0.35 - START.y * away;
      rock.place({ x, y, turn: this.kit.isStill() ? 0 : time * 9 });
      tail.setPosition(x + side * 22, y - 62).setDisplaySize(74, 230).setRotation(side * 0.33).setAlpha(0.75);
    });
  }

  /** Dust where a rock has just hit. */
  land(x: number, y: number): void {
    this.puffs.burst(x, y, 1);
  }

  /** The mark closes in while the rock comes closer. */
  private placeMark(mark: Figure, { x, y, left }: FallingRock, time: number): void {
    const close = 1 - left / SKYFALL.warningSeconds;
    const blink = this.kit.isStill() ? 1 : 0.72 + 0.28 * Math.sin(time * 16);
    mark.place({ x, y: y - 1, scaleX: 1.25 - 0.25 * close, alpha: blink });
  }
}

function addMark(kit: ArtKit, tag: Tag): Figure {
  const { width, height } = MARK;
  const ring = new Path2D();
  ring.ellipse(width / 2, height / 2, width / 2 - 4, height / 2 - 4, 0, 0, Math.PI * 2);
  const cross = new Path2D();
  cross.moveTo(width / 2 - 9, height / 2 - 4);
  cross.lineTo(width / 2 + 9, height / 2 + 4);
  cross.moveTo(width / 2 + 9, height / 2 - 4);
  cross.lineTo(width / 2 - 9, height / 2 + 4);
  return new Figure(kit, {
    width,
    height,
    tag,
    depth: DEPTH.onLand + 3,
    outline: ring,
    net: cross,
    draw: (context) => {
      context.fillStyle = 'rgba(20, 8, 16, 0.5)';
      context.fill(ring);
      for (const [color, line] of [['#20101a', 6], ['#ffd9a0', 3]] as const) {
        context.lineCap = 'round';
        context.lineWidth = line;
        context.strokeStyle = color;
        context.setLineDash([12, 8]);
        context.stroke(ring);
        context.setLineDash([]);
        context.stroke(cross);
      }
    },
  });
}

function addRock(kit: ArtKit, look: CreatureLook, tag: Tag): Figure {
  const middle = ROCK / 2;
  const shape = (share: number): Path2D => {
    const path = new Path2D();
    for (let i = 0; i < 9; i++) {
      const angle = (i / 9) * Math.PI * 2;
      const radius = (middle - 4) * share * (0.84 + 0.16 * Math.sin(i * 2.7));
      path.lineTo(middle + Math.cos(angle) * radius, middle + Math.sin(angle) * radius);
    }
    path.closePath();
    return path;
  };
  return new Figure(kit, {
    width: ROCK,
    height: ROCK,
    tag,
    depth: DEPTH.explorer + 3,
    outline: shape(1),
    net: shape(0.55),
    draw: (context) => {
      context.lineJoin = 'round';
      context.lineWidth = 3;
      context.strokeStyle = look.outline;
      context.stroke(shape(1));
      look.shell.forEach((color, i) => {
        context.fillStyle = color;
        context.fill(shape(1 - (i / look.shell.length) * 0.92));
      });
      context.lineWidth = 2;
      context.strokeStyle = '#ffd08a';
      context.stroke(shape(0.96));
    },
  });
}
