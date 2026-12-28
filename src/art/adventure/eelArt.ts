import type Phaser from 'phaser';
import type { Eel } from '../../logic/adventure/eel';
import { EEL } from '../../config/adventureTuning';
import { VIEW } from '../../config/tuning';
import { createGlow } from '../glow';
import { DEPTH, type ArtKit, type Living, type Moment } from '../kit';
import { Figure } from './figure';
import type { CreatureLook } from './looks';
import { MoodSigns } from './moodSigns';

const HOLE = { width: 62, height: 78 };
const HEAD = { width: 62, height: 48, x: 34, y: 25 };
const RING = 32;
/** The rings of its body lie so close together that they overlap. */
const SPACING = 15;
const EYE = { hidden: 26, warning: 70 };

/** Two lights in a dark hole. When they get bright, a banded body shoots out. */
export class EelArt implements Living {
  private readonly head: Figure;
  private readonly rings: readonly Figure[];
  private readonly eyes: readonly Phaser.GameObjects.Image[];
  private readonly signs: MoodSigns;

  constructor(
    private readonly kit: ArtKit,
    private readonly eel: Eel,
    look: CreatureLook,
  ) {
    const { hole } = eel;
    addHole(kit, look).place({ x: hole.x - hole.facing * 4, y: hole.y });
    const count = Math.ceil(EEL.reach / SPACING);
    // Begins with the last ring, because the one right behind the head has to lie on top.
    this.rings = Array.from({ length: count }, (_, i) => addRing(kit, look, count - 1 - i, count)).reverse();
    this.head = addHead(kit, look);
    const color = Number.parseInt(look.light.slice(1), 16);
    this.eyes = [0, 1].map(() => kit.stage.addPainted(createGlow(kit.scene, color), DEPTH.glowing + 1));
    this.signs = new MoodSigns(kit);
  }

  update({ time, scrollX }: Moment): void {
    const { eel, kit } = this;
    const { hole, x, y, mood, out, facing, since } = eel;
    const isInView = hole.x > scrollX - 320 && hole.x < scrollX + VIEW.width + 320;
    const isOut = isInView && out > 2;
    const isStill = kit.isStill();
    this.signs.update(x + facing * 6, y - 20, time, isInView && mood === 'warning', isOut ? eel.stunnedFor : 0);

    const turn = Math.atan2(y - hole.y, Math.abs(x - hole.x) || 1) * facing;
    if (isOut) this.head.place({ x, y, turn, scaleX: facing });
    else this.head.hide();
    this.rings.forEach((ring, i) => {
      const at = out - 8 - i * SPACING;
      if (!isOut || at < 0) return ring.hide();
      const share = at / out;
      const wave = isStill ? 0 : Math.sin(at * 0.035 - time * 9) * Math.sin(share * Math.PI) * 9;
      ring.place({
        x: hole.x + (x - hole.x) * share - Math.sin(turn) * wave * facing,
        y: hole.y + (y - hole.y) * share + wave,
        scaleX: Math.min(1, 0.5 + at / 40),
        scaleY: Math.min(1, 0.5 + at / 40),
      });
    });

    const excitement = mood === 'warning' ? Math.min(1, since / 0.3) : mood === 'lunging' ? 1 : 0;
    const size = EYE.hidden + (EYE.warning - EYE.hidden) * excitement;
    const blink = !isStill && mood === 'hidden' && Math.sin(time * 0.9 + hole.x) > 0.985 ? 0 : 1;
    this.eyes.forEach((eye, i) => {
      // In the hole both eyes look at you. Outside, you see the head from its side.
      const [across, down] = isOut ? [10, -5] : [2, i === 0 ? -8 : 8];
      eye
        .setVisible(isInView && !(isOut && i === 1))
        .setPosition(x + facing * across, y + down)
        .setDisplaySize(size, size)
        .setAlpha((mood === 'stunned' ? 0.25 : 0.75 + 0.25 * excitement) * blink);
    });
  }
}

/** A round, dark opening in the wall. */
function addHole(kit: ArtKit, look: CreatureLook): Figure {
  const { width, height } = HOLE;
  const oval = (share: number): Path2D => {
    const path = new Path2D();
    path.ellipse(width / 2, height / 2, (width / 2 - 4) * share, (height / 2 - 4) * share, 0, 0, Math.PI * 2);
    return path;
  };
  return new Figure(kit, {
    width,
    height,
    depth: DEPTH.land + 1,
    outline: oval(1),
    net: oval(0.7),
    draw: (context) => {
      const rings = [look.shell[5], look.shell[1], look.shell[0], look.outline, '#050417'];
      rings.forEach((color, i) => {
        context.fillStyle = color;
        context.fill(oval(1 - i * 0.08));
      });
    },
  });
}

/** @param order 0 is the ring right behind the head. The body gets thinner toward its end. */
function addRing(kit: ArtKit, look: CreatureLook, order: number, count: number): Figure {
  const radius = 13.5 - (order / count) * 3;
  const disc = (size: number): Path2D => {
    const path = new Path2D();
    path.arc(RING / 2, RING / 2, size, 0, Math.PI * 2);
    return path;
  };
  const isLight = order % 3 === 1;
  return new Figure(kit, {
    width: RING,
    height: RING,
    depth: DEPTH.explorer + 1,
    outline: disc(radius),
    draw: (context) => {
      context.lineWidth = 2.4;
      context.strokeStyle = look.outline;
      context.stroke(disc(radius));
      const skin = context.createLinearGradient(0, RING / 2 - radius, 0, RING / 2 + radius);
      skin.addColorStop(0, look.shell[isLight ? 3 : 1]);
      skin.addColorStop(0.55, look.shell[isLight ? 3 : 5]);
      skin.addColorStop(1, look.shell[isLight ? 4 : 0]);
      context.fillStyle = skin;
      context.fill(disc(radius));
    },
  });
}

/** Looks to the right. Its mouth is a little open, and it has a small comb. */
function addHead(kit: ArtKit, look: CreatureLook): Figure {
  const { width, height, x, y } = HEAD;
  const skull = new Path2D();
  skull.moveTo(x - 24, y - 11);
  skull.bezierCurveTo(x - 10, y - 20, x + 12, y - 18, x + 25, y - 5);
  skull.lineTo(x + 6, y + 1);
  skull.lineTo(x + 22, y + 7);
  skull.bezierCurveTo(x + 8, y + 17, x - 12, y + 16, x - 24, y + 11);
  skull.quadraticCurveTo(x - 30, y, x - 24, y - 11);
  skull.closePath();
  const comb = polygonOf([[x - 22, y - 11], [x - 20, y - 21], [x - 12, y - 16], [x - 7, y - 23], [x, y - 17], [x + 5, y - 20], [x + 8, y - 13]]);
  const outline = new Path2D();
  outline.addPath(comb);
  outline.addPath(skull);
  return new Figure(kit, {
    width,
    height,
    pivot: { x, y },
    depth: DEPTH.explorer + 3,
    outline,
    draw: (context) => {
      context.lineJoin = 'round';
      context.lineWidth = 3;
      context.strokeStyle = look.outline;
      context.stroke(comb);
      context.fillStyle = look.shell[3];
      context.fill(comb);
      context.stroke(skull);
      const skin = context.createLinearGradient(0, y - 16, 0, y + 14);
      skin.addColorStop(0, look.shell[1]);
      skin.addColorStop(0.55, look.shell[5]);
      skin.addColorStop(1, look.shell[4]);
      context.fillStyle = skin;
      context.fill(skull);
      context.beginPath();
      context.arc(x + 10, y - 5, 4, 0, Math.PI * 2);
      context.fillStyle = look.light;
      context.fill();
      context.lineWidth = 1.6;
      context.stroke();
      context.beginPath();
      context.arc(x + 11.4, y - 5, 1.6, 0, Math.PI * 2);
      context.fillStyle = look.outline;
      context.fill();
    },
  });
}

function polygonOf(points: readonly (readonly [number, number])[]): Path2D {
  const path = new Path2D();
  for (const [x, y] of points) path.lineTo(x, y);
  path.closePath();
  return path;
}
