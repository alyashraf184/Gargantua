import type Phaser from 'phaser';
import type { Lantern } from '../../logic/adventure/lantern';
import { VIEW } from '../../config/tuning';
import { canSee, onScreen } from '../../view';
import { createGlow } from '../glow';
import { DEPTH, type ArtKit, type Living, type Moment } from '../kit';
import { Figure } from './figure';
import type { CreatureLook } from './looks';
import { MoodSigns } from './moodSigns';

const BELL = { width: 60, height: 44, foot: 34 };
const ARMS = { width: 48, height: 44 };

/** A jelly with a lamp inside. It pushes itself up with soft strokes, and sinks like a leaf. */
export class LanternArt implements Living {
  private readonly bell: Figure;
  private readonly arms: Figure;
  private readonly lamp: Phaser.GameObjects.Image;
  private readonly signs: MoodSigns;

  constructor(
    private readonly kit: ArtKit,
    private readonly lantern: Lantern,
    look: CreatureLook,
  ) {
    this.arms = addArms(kit, look);
    this.bell = addBell(kit, look);
    const color = Number.parseInt(look.light.slice(1), 16);
    this.lamp = kit.stage.addPainted(createGlow(kit.scene, color), DEPTH.glowing);
    this.signs = new MoodSigns(kit, 26);
  }

  update(moment: Moment): void {
    const { time } = moment;
    const { lantern, kit } = this;
    const { x, y, mood, stroke } = lantern;
    const height = onScreen(moment, x, y).y;
    const isInView = canSee(moment, x, 90) && height > -90 && height < VIEW.height + 90;
    this.lamp.setVisible(isInView);
    this.signs.update(x, y - 22, time, false, isInView ? lantern.stunnedFor : 0);
    if (!isInView) {
      this.bell.hide();
      this.arms.hide();
      return;
    }
    const isStill = kit.isStill();
    const isStunned = mood === 'stunned';
    const sway = isStill ? 0 : Math.sin(time * 1.1 + y * 0.01 + x) * (isStunned ? 0.3 : 0.09);
    // A closed umbrella is narrow and tall.
    this.bell.place({ x, y: y + 6, turn: sway, scaleX: 1.04 - stroke * 0.26, scaleY: 0.96 + stroke * 0.16 });
    const trail = mood === 'rising' ? 1.12 + stroke * 0.12 : 0.82;
    this.arms.place({ x, y: y + 4, turn: -sway * 1.6, scaleX: 1 - stroke * 0.24, scaleY: trail });
    const breath = isStill ? 0 : 0.08 * Math.sin(time * 2 + x);
    const size = 150 + stroke * 26;
    this.lamp.setPosition(x, y).setDisplaySize(size, size).setAlpha(isStunned ? 0.14 : 0.52 + breath + stroke * 0.16);
  }
}

function addBell(kit: ArtKit, look: CreatureLook): Figure {
  const { width, height, foot } = BELL;
  const middle = width / 2;
  /** @param share 1 is the whole umbrella. Smaller ones lie inside it, like the rings of an agate. */
  const dome = (share: number): Path2D => {
    const half = 25 * share;
    const top = foot - 30 * share;
    const path = new Path2D();
    path.moveTo(middle - half, foot);
    path.bezierCurveTo(middle - half * 1.12, top + 4, middle - half * 0.6, top, middle, top);
    path.bezierCurveTo(middle + half * 0.6, top, middle + half * 1.12, top + 4, middle + half, foot);
    // A wavy hem.
    for (let i = 0; i < 4; i++) {
      const from = middle + half - (half * 2 * i) / 4;
      path.quadraticCurveTo(from - half / 4, foot + 7 * share, from - half / 2, foot);
    }
    path.closePath();
    return path;
  };
  const net = new Path2D();
  net.addPath(dome(0.7));
  net.addPath(dome(0.4));
  return new Figure(kit, {
    width,
    height,
    pivot: { x: middle, y: foot - 6 },
    depth: DEPTH.glowing + 2,
    outline: dome(1),
    net,
    draw: (context) => {
      context.lineJoin = 'round';
      context.lineWidth = 3;
      context.strokeStyle = look.outline;
      context.stroke(dome(1));
      const bands = [look.shell[0], look.shell[1], look.shell[5], look.shell[3], look.light, '#ffffff'];
      bands.forEach((color, i) => {
        context.globalAlpha = i < 3 ? 0.9 : 1;
        context.fillStyle = color;
        context.fill(dome(1 - i * 0.16));
      });
      context.globalAlpha = 0.8;
      context.lineWidth = 1.6;
      context.strokeStyle = look.light;
      context.stroke(dome(0.97));
    },
  });
}

function addArms(kit: ArtKit, look: CreatureLook): Figure {
  const { width, height } = ARMS;
  const arms = new Path2D();
  for (let i = 0; i < 6; i++) {
    const x = 7 + i * 6.8;
    const reach = i % 2 === 0 ? 30 : 38;
    const side = i < 3 ? -1 : 1;
    arms.moveTo(x, 2);
    arms.bezierCurveTo(x + side * 5, reach * 0.35, x - side * 5, reach * 0.65, x + side * 2, reach);
  }
  return new Figure(kit, {
    width,
    height,
    pivot: { x: width / 2, y: 0 },
    depth: DEPTH.glowing + 1,
    outline: arms,
    draw: (context) => {
      context.lineCap = 'round';
      for (const [thickness, color] of [[4.4, look.outline], [2.2, look.shell[3]]] as const) {
        context.lineWidth = thickness;
        context.strokeStyle = color;
        context.stroke(arms);
      }
    },
  });
}
