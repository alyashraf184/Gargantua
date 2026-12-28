import type Phaser from 'phaser';
import type { Guardian, GuardianMood } from '../../logic/adventure/guardian';
import type { Point } from '../field';
import { createGlow } from '../glow';
import { DEPTH, type ArtKit, type Moment } from '../kit';
import { Figure } from './figure';
import type { GuardianBody } from './guardianArt';
import type { CreatureLook } from './looks';

const BODY = { width: 206, height: 86, belly: { x: 100, y: 66 } };
const WING = { width: 184, height: 136, shoulder: { x: 104, y: 12 } };
const TAIL = { width: 136, height: 40, root: { x: 130, y: 20 } };
const EYE = 26;
const DEPTH_OF_BODY = DEPTH.explorer - 4;
/** Signs along the way of a swoop: dots where it flies high, and arrows wherever it would hit you. */
const TRAIL = 19;
const SIGN = 30;
/** How far the arrows are above the ground. */
const ARROWS_AT = 36;
/** The signs appear one after the other, from the start to the end, within this many seconds. */
const TRAIL_SECONDS = 0.7;

/** How it holds itself. All numbers glide from one mood to the next. */
interface Stance {
  /** How high it hovers above its feet. */
  lift: number;
  /** Where its wings are on average: 1 is all the way down, and -1 all the way up. */
  wings: number;
  /** How far they beat, and how fast. */
  beat: number;
  tempo: number;
}

const HOVERING: Stance = { lift: 30, wings: -0.5, beat: 0.36, tempo: 3.2 };

const STANCES: Readonly<Partial<Record<GuardianMood, Stance>>> = {
  asleep: { lift: 10, wings: 0.32, beat: 0.03, tempo: 1.3 },
  calm: { lift: 38, wings: -0.5, beat: 0.36, tempo: 1.7 },
  crouching: { lift: 6, wings: -0.95, beat: 0.05, tempo: 30 },
  leaping: { lift: 6, wings: 0.1, beat: 0.8, tempo: 9 },
  gathering: { lift: 10, wings: -0.55, beat: 0.4, tempo: 6 },
  // Raised a little, so that they do not touch the ground.
  swooping: { lift: 0, wings: -0.55, beat: 0.22, tempo: 7 },
  dizzy: { lift: 18, wings: 0.42, beat: 0.12, tempo: 2.4 },
  startled: { lift: 34, wings: -0.55, beat: 0.4, tempo: 12 },
};

/**
 * Seen exactly from the side, a wing would be as thin as paper. So it skips the
 * middle of its way. The body is thick enough to hide that.
 */
const THINNEST = 0.26;
const wingAt = (position: number): number => (position < 0 ? -1 : 1) * Math.max(THINNEST, Math.abs(position));

/** Its eyes are closed in these moods. */
const RESTING: ReadonlySet<GuardianMood> = new Set(['asleep', 'calm', 'startled']);

/** A ray as big as a boat, with a sea of small lights on its back. It flies as if the air were water. */
export class RayBody implements GuardianBody {
  private readonly body: Figure;
  /** The one on the far side first. */
  private readonly wings: readonly [Figure, Figure];
  private readonly tail: Figure;
  private readonly eyes: { open: Figure; closed: Figure };
  private readonly glow: Phaser.GameObjects.Image;
  private readonly trail: readonly { dot: Phaser.GameObjects.Image; arrow: Phaser.GameObjects.Image }[];
  private readonly now: Stance;
  private tilt = 0;
  private last: Point;
  private beaten = 0;

  constructor(
    private readonly kit: ArtKit,
    private readonly guardian: Guardian,
    look: CreatureLook,
  ) {
    const { scene, stage, pictures } = kit;
    const light = Number.parseInt(look.light.slice(1), 16);
    this.tail = addTail(kit, look);
    this.wings = [addWing(kit, look, true), addWing(kit, look, false)];
    this.body = addBody(kit, look);
    this.eyes = { open: addEye(kit, look, true), closed: addEye(kit, look, false) };
    this.glow = stage.addPainted(createGlow(scene, light), DEPTH_OF_BODY - 3);
    const [dot, arrow] = [paintDot, paintArrow].map((paint) =>
      pictures.paint(SIGN, SIGN, (context) => paint(context, look)),
    );
    const addSign = (picture: string): Phaser.GameObjects.Image =>
      stage.addPainted(scene.add.image(0, 0, picture).setVisible(false), DEPTH.explorer + 3);
    this.trail = Array.from({ length: TRAIL }, () => ({ dot: addSign(dot), arrow: addSign(arrow) }));
    this.now = { ...(STANCES[guardian.mood] ?? HOVERING) };
    this.last = { x: guardian.x, y: guardian.y };
  }

  pose({ seconds, time }: Moment): Point {
    const { guardian, kit, now } = this;
    const { x, y, facing, mood, since } = guardian;
    const isStill = kit.isStill();
    const wanted = STANCES[mood] ?? HOVERING;
    const share = isStill ? 1 : 1 - Math.exp(-7 * seconds);
    for (const key of ['lift', 'wings', 'beat', 'tempo'] as const) now[key] += (wanted[key] - now[key]) * share;
    if (!isStill) this.beaten += now.tempo * seconds;

    const wave = (speed: number, late = 0): number => (isStill ? 0 : Math.sin(time * speed - late));
    const isDizzy = mood === 'dizzy';
    // In the air, its nose points to where it flies.
    const [dx, dy] = [Math.abs(x - this.last.x), y - this.last.y];
    this.last = { x, y };
    const slope = dx > 0.2 ? Math.max(-0.5, Math.min(0.5, Math.atan2(dy, dx))) : 0;
    this.tilt += (slope - this.tilt) * (isStill ? 1 : 1 - Math.exp(-9 * seconds));
    const turn = (this.tilt + (isDizzy ? wave(2.6) * 0.16 : wave(1.3) * 0.025)) * facing;
    const shake = mood === 'waking' || mood === 'crouching' ? wave(66) * 1.6 : 0;
    const drift = mood === 'asleep' ? 0 : wave(1.7) * 4;
    const belly = { x: x + shake, y: y - now.lift + drift };
    const at = (ahead: number, up: number): Point => ({
      x: belly.x + ahead * facing * Math.cos(turn) + up * Math.sin(turn),
      y: belly.y + ahead * facing * Math.sin(turn) - up * Math.cos(turn),
    });

    this.body.place({ ...belly, turn, scaleX: facing });
    const beat = isStill ? 0 : Math.sin(this.beaten);
    this.wings.forEach((wing, i) => {
      const isFar = i === 0;
      const late = isStill ? 0 : Math.sin(this.beaten - (isFar ? 0.5 : 0));
      const position = now.wings + now.beat * (isDizzy && isFar ? -beat : late);
      wing.place({
        ...at(isFar ? 10 : 0, isFar ? 36 : 22),
        turn,
        scaleX: facing,
        scaleY: wingAt(position) * (isFar ? 0.86 : 1),
      });
    });
    this.tail.place({ ...at(-68, 21), turn: turn + (wave(1.9, 0.8) * 0.14 + 0.06) * facing, scaleX: facing });
    const { open, closed } = this.eyes;
    const [eye, other] = RESTING.has(mood) ? [closed, open] : [open, closed];
    eye.place({ ...at(66, 30), turn, scaleX: facing });
    other.hide();
    this.glow
      .setVisible(true)
      .setPosition(belly.x, belly.y - 26)
      .setDisplaySize(330, 210)
      .setAlpha((guardian.isAwake ? 0.34 : 0.2) + wave(2.2) * 0.05);
    this.lightTheWay(mood === 'gathering' ? since : mood === 'swooping' ? Infinity : 0, time);
    return at(70, 50);
  }

  hide(): void {
    for (const part of [this.body, ...this.wings, this.tail, ...Object.values(this.eyes)]) part.hide();
    for (const image of [this.glow, ...this.trail.flatMap(({ dot, arrow }) => [dot, arrow])]) image.setVisible(false);
  }

  /** Shows the whole way of the next swoop. The signs behind it disappear. */
  private lightTheWay(shownFor: number, time: number): void {
    const { guardian, kit } = this;
    const { swoop } = guardian;
    this.trail.forEach(({ dot, arrow }, i) => {
      const t = i / (TRAIL - 1);
      const x = swoop ? swoop.from + (swoop.to - swoop.from) * t : 0;
      const ahead = swoop ? (x - guardian.x) * Math.sign(swoop.to - swoop.from) : 0;
      const isBehind = shownFor === Infinity && ahead < WING.width / 2;
      const isOn = swoop !== undefined && !isBehind && shownFor > t * TRAIL_SECONDS;
      const isLow = isOn && guardian.isLowOver(swoop, x);
      dot.setVisible(isOn && !isLow);
      arrow.setVisible(isLow);
      if (!isOn) return;
      // A wave runs along the signs, in the direction of the flight.
      const pulse = kit.isStill() ? 0.5 : 0.5 + 0.5 * Math.sin(time * 9 - i * 0.9);
      (isLow ? arrow : dot)
        .setPosition(x, kit.terrain.groundY(x) - (isLow ? ARROWS_AT : guardian.heightAt(swoop, x) + 24))
        .setScale(0.8 + 0.3 * pulse)
        .setAlpha(0.75 + 0.25 * pulse);
    });
  }
}

/** The same shape, smaller and smaller toward one spot, like the rings of an agate. */
function fillRings(
  context: CanvasRenderingContext2D,
  shape: Path2D,
  colors: readonly string[],
  to: Point,
  smallest = 0.06,
): void {
  colors.forEach((color, i) => {
    const size = 1 - (i / colors.length) * (1 - smallest);
    const ring = new Path2D();
    ring.addPath(shape, new DOMMatrix().translate(to.x, to.y).scale(size).translate(-to.x, -to.y));
    context.fillStyle = color;
    context.fill(ring);
  });
}

const pick = ({ shell, shine }: CreatureLook, order: readonly number[]): string[] =>
  order.map((i) => shell[i] ?? shine);

/** It looks to the right. Two soft horns at the front lead the water into its mouth. */
function addBody(kit: ArtKit, look: CreatureLook): Figure {
  const { width, height, belly } = BODY;
  const shape = new Path2D();
  shape.moveTo(8, 48);
  shape.bezierCurveTo(40, 38, 62, 18, 104, 18);
  shape.bezierCurveTo(142, 18, 170, 24, 180, 38);
  // The soft horn is rolled in a little, like a leaf.
  shape.bezierCurveTo(192, 36, 203, 44, 202, 56);
  shape.bezierCurveTo(201, 66, 190, 69, 184, 62);
  shape.bezierCurveTo(181, 58, 177, 57, 172, 60);
  shape.bezierCurveTo(134, 71, 70, 68, 8, 48);
  shape.closePath();
  const lines = new Path2D();
  lines.moveTo(20, 47);
  lines.bezierCurveTo(70, 58, 130, 60, 172, 50);
  // Slits to breathe through.
  for (const x of [122, 130, 138]) {
    lines.moveTo(x, 50);
    lines.quadraticCurveTo(x + 4, 56, x + 2, 62);
  }
  lines.moveTo(188, 48);
  lines.quadraticCurveTo(196, 52, 191, 59);
  return new Figure(kit, {
    width,
    height,
    pivot: belly,
    depth: DEPTH_OF_BODY,
    outline: shape,
    net: lines,
    draw: (context) => {
      context.lineJoin = 'round';
      context.lineCap = 'round';
      context.lineWidth = 5;
      context.strokeStyle = look.outline;
      context.stroke(shape);
      fillRings(context, shape, pick(look, [0, 1, 5, 2, 0, 1, 3, 4, 3, 5, 0]), { x: 96, y: 32 });
      context.save();
      context.clip(shape);
      // Its belly is pale, like that of many animals in the sea.
      const pale = context.createLinearGradient(0, 46, 0, 70);
      pale.addColorStop(0, 'rgba(255, 241, 230, 0)');
      pale.addColorStop(0.5, 'rgba(255, 241, 230, 0.85)');
      context.fillStyle = pale;
      context.fillRect(0, 40, width, height);
      context.lineWidth = 2;
      context.globalAlpha = 0.5;
      context.strokeStyle = look.outline;
      context.stroke(lines);
      context.restore();
      paintSparks(context, look, [[46, 41, 2.2], [64, 33, 3], [84, 26, 2.6], [108, 24, 3.4], [130, 26, 2.4], [150, 31, 2]]);
      context.lineWidth = 1.8;
      context.strokeStyle = look.shine;
      context.beginPath();
      context.moveTo(48, 35);
      context.bezierCurveTo(78, 20, 122, 14, 164, 28);
      context.stroke();
    },
  });
}

/** It hangs down from the shoulder. The tip is far behind, so it looks fast even when it rests. */
function addWing(kit: ArtKit, look: CreatureLook, isFar: boolean): Figure {
  const { width, height, shoulder } = WING;
  const shape = new Path2D();
  shape.moveTo(172, 12);
  shape.bezierCurveTo(168, 50, 122, 104, 26, 130);
  shape.bezierCurveTo(56, 100, 60, 52, 18, 14);
  shape.quadraticCurveTo(96, 0, 172, 12);
  shape.closePath();
  const ribs = new Path2D();
  for (const x of [52, 88, 126]) {
    ribs.moveTo(x, 10);
    ribs.quadraticCurveTo(x + 10, 60, 40 + (x - 52) * 0.12, 120);
  }
  return new Figure(kit, {
    width,
    height,
    pivot: shoulder,
    depth: DEPTH_OF_BODY + (isFar ? -1 : 1),
    outline: shape,
    net: ribs,
    draw: (context) => {
      context.lineJoin = 'round';
      context.lineWidth = 4.5;
      context.strokeStyle = look.outline;
      context.stroke(shape);
      const colors = isFar ? [2, 0, 2, 5, 0] : [5, 1, 0, 3, 1, 5, 2, 0];
      fillRings(context, shape, pick(look, colors), { x: 104, y: 20 }, 0.16);
      context.save();
      context.clip(shape);
      context.lineWidth = 1.8;
      context.globalAlpha = 0.35;
      context.stroke(ribs);
      context.restore();
      if (!isFar) paintSparks(context, look, [[52, 112, 2.6], [78, 92, 3.2], [106, 70, 3], [132, 44, 2.6], [70, 40, 2.4]]);
      context.lineWidth = 1.6;
      context.strokeStyle = look.shine;
      context.beginPath();
      context.moveTo(168, 20);
      context.bezierCurveTo(158, 56, 114, 102, 36, 125);
      context.stroke();
    },
  });
}

/** Long and thin, with a small lamp at its end. */
function addTail(kit: ArtKit, look: CreatureLook): Figure {
  const { width, height, root } = TAIL;
  const shape = new Path2D();
  shape.moveTo(root.x, root.y - 6);
  shape.bezierCurveTo(96, 14, 52, 26, 16, 16);
  shape.bezierCurveTo(8, 12, 6, 24, 14, 24);
  shape.bezierCurveTo(54, 34, 98, 26, root.x, root.y + 7);
  shape.closePath();
  return new Figure(kit, {
    width,
    height,
    pivot: root,
    depth: DEPTH_OF_BODY - 2,
    outline: shape,
    draw: (context) => {
      context.lineJoin = 'round';
      context.lineWidth = 4;
      context.strokeStyle = look.outline;
      context.stroke(shape);
      const skin = context.createLinearGradient(0, 0, width, 0);
      pick(look, [4, 3, 1, 5, 0]).forEach((color, i, all) => skin.addColorStop(i / (all.length - 1), color));
      context.fillStyle = skin;
      context.fill(shape);
      paintSparks(context, look, [[13, 19, 4.4]]);
    },
  });
}

function addEye(kit: ArtKit, look: CreatureLook, isOpen: boolean): Figure {
  const middle = EYE / 2;
  const lid = new Path2D();
  if (isOpen) lid.arc(middle, middle, 6.5, 0, Math.PI * 2);
  else lid.arc(middle, middle - 3, 6.5, 0.12 * Math.PI, 0.88 * Math.PI);
  return new Figure(kit, {
    width: EYE,
    height: EYE,
    depth: DEPTH_OF_BODY + 2,
    outline: lid,
    isHollow: true,
    draw: (context) => {
      context.lineCap = 'round';
      context.lineWidth = isOpen ? 2.4 : 3;
      context.strokeStyle = look.outline;
      if (!isOpen) {
        context.stroke(lid);
        return;
      }
      context.fillStyle = look.light;
      context.fill(lid);
      context.stroke(lid);
      context.beginPath();
      context.arc(middle + 2, middle + 0.5, 2.8, 0, Math.PI * 2);
      context.fillStyle = look.outline;
      context.fill();
    },
  });
}

/** Little lamps in its skin. */
function paintSparks(
  context: CanvasRenderingContext2D,
  look: CreatureLook,
  sparks: readonly (readonly [x: number, y: number, size: number])[],
): void {
  for (const [x, y, size] of sparks) {
    context.beginPath();
    context.arc(x, y, size * 1.9, 0, Math.PI * 2);
    context.globalAlpha = 0.3;
    context.fillStyle = look.light;
    context.fill();
    context.beginPath();
    context.arc(x, y, size, 0, Math.PI * 2);
    context.globalAlpha = 1;
    context.fill();
  }
}

/** The signs have a dark edge, because behind them can be a very bright sky. */
function paintDot(context: CanvasRenderingContext2D, look: CreatureLook): void {
  context.beginPath();
  context.arc(SIGN / 2, SIGN / 2, 5.5, 0, Math.PI * 2);
  context.lineWidth = 3.4;
  context.strokeStyle = look.outline;
  context.stroke();
  context.fillStyle = look.light;
  context.fill();
}

/** An arrow that points down: watch out, it will be right here. */
function paintArrow(context: CanvasRenderingContext2D, look: CreatureLook): void {
  const arrow = new Path2D();
  for (const [x, y] of [[4, 7], [26, 7], [15, 25]] as const) arrow.lineTo(x, y);
  arrow.closePath();
  context.lineJoin = 'round';
  context.lineWidth = 5;
  context.strokeStyle = look.outline;
  context.stroke(arrow);
  context.fillStyle = look.shell[3] ?? look.light;
  context.fill(arrow);
  context.lineWidth = 1.6;
  context.strokeStyle = look.light;
  context.stroke(arrow);
}
