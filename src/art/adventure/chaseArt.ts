import type Phaser from 'phaser';
import { VIEW } from '../../config/tuning';
import type { Chase } from '../../logic/adventure/chase';
import { css, rgb } from '../color';
import type { Point } from '../field';
import { createGlow } from '../glow';
import { HONEST } from '../honest';
import { DEPTH, type ArtKit, type Living, type Moment } from '../kit';
import { polygon } from '../props';
import { Random } from '../random';
import { Figure } from './figure';

/** What the wall that comes after you is made of. */
export interface ChaseLook {
  /** Pointed crystals, or round clouds. */
  shape: 'crystals' | 'clouds';
  /** From the front to the inside of it. */
  colors: readonly string[];
  /** The bright edges of its front. */
  edge: string;
  /** The light that it pushes in front of itself. */
  glow: number;
  /** Clouds of hot ash are real on Earth. Ice that runs is not. */
  tag: 'theory' | 'imagined';
}

/** The pattern repeats after this height, so it can be as tall as we like. */
const REPEAT = 420;
const FRONT = { width: 380, height: REPEAT * 3 };
/** Every color begins this much farther back than the one before. */
const ROW = 58;
/** The points of the front row are up to this far apart from each other. */
const UNEVEN = 54;
/** The front swings forward and back by this much, in long waves. No ice grows in a straight line. */
const SWING = 22;
/** Its foremost points are this far in front of the line that hurts. */
const AHEAD = 34;
const DUST = 26;
/** Long crystals that shoot out of the front, one after the other. */
const SPIKES = 7;
const SPIKE = { width: 150, height: 56 };
/** Under water, ice grows up to the surface. This is the row of points at its top. */
const CROWN = { width: 420, height: 170, tips: 34 };
/** Below the points at the top, the crown gets see-through and shows the wall behind it. */
const CROWN_SOLID = 70;

/** A wall of frost or ash that comes from the left, right behind you. */
export class ChaseArt implements Living {
  private readonly fronts: readonly Phaser.GameObjects.Image[];
  private readonly body: Phaser.GameObjects.Image;
  /** Only where there is a surface of water that the ice cannot leave. */
  private readonly crowns: readonly { images: readonly Phaser.GameObjects.Image[]; order: number }[];
  private readonly spikes: readonly { figure: Figure; down: number; pace: number; size: number }[];
  private readonly glow: Phaser.GameObjects.Image;
  private readonly dust: readonly { image: Phaser.GameObjects.Image; ahead: number; down: number; pace: number }[];

  constructor(
    private readonly kit: ArtKit,
    private readonly chase: Chase,
    look: ChaseLook,
  ) {
    const { scene, stage, pictures } = kit;
    const depth = DEPTH.glowing + 2;
    const inside = look.colors[look.colors.length - 1];
    const fill = pictures.paintSoft(4, 4, (context) => {
      context.fillStyle = inside;
      context.fillRect(0, 0, 4, 4);
    });
    this.body = stage.addPainted(scene.add.image(0, 0, fill).setOrigin(1, 0), depth);
    const rows = rowsOf(look);
    const painted = pictures.paint(FRONT.width, FRONT.height, (context) => paintFront(context, look, rows));
    const honest = pictures.paint(FRONT.width, FRONT.height, (context) => paintHonestFront(context, look, rows));
    this.fronts = [
      stage.addPainted(scene.add.image(0, 0, painted), depth),
      stage.addHonest(scene.add.image(0, 0, honest), depth),
    ];
    for (const front of this.fronts) front.setOrigin(1, 0);
    this.crowns = kit.terrain.sea === undefined ? [] : addCrowns(kit, look, depth + 0.2);
    this.glow = stage.addPainted(createGlow(scene, look.glow), depth - 1);
    const random = new Random('chase dust');
    this.spikes = Array.from({ length: look.shape === 'crystals' ? SPIKES : 0 }, (_, i) => ({
      figure: addSpike(kit, look, depth - 0.2),
      down: (i + random.between(0.2, 0.8)) / SPIKES,
      pace: random.between(0.5, 0.9),
      size: random.between(0.7, 1.1),
    }));
    this.dust = Array.from({ length: DUST }, () => ({
      image: stage.addPainted(createGlow(scene, look.glow), depth + 1),
      ahead: random.between(-60, 210),
      down: random.between(0, VIEW.height),
      pace: random.between(0.4, 1.6),
    }));
  }

  update({ time, scrollX, scrollY }: Moment): void {
    const { front } = this.chase;
    // Water can only freeze where there is water.
    const top = Math.max(scrollY, this.kit.terrain.sea ?? -Infinity);
    const height = scrollY + VIEW.height - top;
    const isThere = front !== undefined && front > scrollX - 320 && height > 0;
    const crowns = this.crowns.flatMap(({ images }) => images);
    for (const image of [this.body, ...this.fronts, ...crowns, this.glow]) image.setVisible(isThere);
    for (const { image } of this.dust) image.setVisible(isThere);
    if (!isThere) {
      for (const { figure } of this.spikes) figure.hide();
      return;
    }
    const isStill = this.kit.isStill();
    const shiver = isStill ? 0 : Math.sin(time * 23) * 1.2;
    const right = front + AHEAD + shiver;
    // The points of the crown hide the straight edges of everything else.
    const wallTop = this.crowns.length > 0 && top > scrollY ? top + CROWN_SOLID * 0.7 : top;
    const y = Math.floor(scrollY / REPEAT) * REPEAT;
    for (const image of this.fronts) {
      image.setPosition(right, y);
      // One picture is sharper than the other, so the part to show is a share of its size.
      const scale = image.height / FRONT.height;
      image.setCrop(0, (wallTop - y) * scale, image.width, image.height);
    }
    const inside = right - FRONT.width + 1;
    this.body
      .setVisible(inside > scrollX)
      .setPosition(inside, wallTop)
      .setDisplaySize(Math.max(1, inside - scrollX + 4), scrollY + VIEW.height - wallTop);
    for (const { images, order } of this.crowns) {
      for (const image of images) image.setPosition(right - order * CROWN.width, top);
    }
    this.growSpikes(right, top, height, isStill ? undefined : time);
    this.glow
      .setPosition(front, top + height / 2)
      .setDisplaySize(620, height * 2)
      .setAlpha(isStill ? 0.34 : 0.34 + 0.07 * Math.sin(time * 7));
    for (const { image, ahead, down, pace } of this.dust) {
      const t = isStill ? 0.4 : (time * pace + down * 0.01) % 1;
      const size = 26 * (1 - t);
      image
        .setPosition(front + ahead * t, top + ((down + time * 30 * pace) % height))
        .setDisplaySize(size, size)
        .setAlpha(0.8 * (1 - t));
    }
  }

  /** Each one shoots out of the wall, and then the wall catches up with it. */
  private growSpikes(right: number, top: number, height: number, time: number | undefined): void {
    this.spikes.forEach(({ figure, down, pace, size }, i) => {
      const t = time === undefined ? 0.3 : (time * pace + i * 0.37) % 1;
      const growth = t < 0.25 ? 1 - (1 - t / 0.25) ** 3 : 1 - (t - 0.25) / 0.75;
      const y = top + CROWN_SOLID + (height - CROWN_SOLID) * down;
      const long = (0.45 + 0.55 * growth) * size;
      figure.place({ x: right - SPIKE.width * 0.72, y, scaleX: long, scaleY: size, turn: (down - 0.5) * 0.3 });
    });
  }
}

/**
 * The top of the ice: points that grow up to the surface, but never through it.
 * The first piece bends down to the front, and all others look the same.
 */
function addCrowns(kit: ArtKit, look: ChaseLook, depth: number): ChaseArt['crowns'] {
  const { scene, stage, pictures } = kit;
  const { width, height } = CROWN;
  const count = Math.ceil(VIEW.width / width) + 2;
  const [corner, middle] = [true, false].map((isCorner) => {
    const tips = crownTips(look, isCorner);
    return [
      pictures.paint(width, height, (context) => paintCrown(context, look, tips, isCorner)),
      pictures.paint(width, height, (context) => paintHonestCrown(context, tips, isCorner)),
    ] as const;
  });
  return Array.from({ length: count }, (_, order) => {
    const [painted, honest] = order === 0 ? corner : middle;
    const images = [
      stage.addPainted(scene.add.image(0, 0, painted), depth),
      stage.addHonest(scene.add.image(0, 0, honest), depth),
    ];
    return { order, images: images.map((image) => image.setOrigin(1, 0)) };
  });
}

/** One point of the crown, from its foot to its tip. */
interface CrownTip {
  color: string;
  foot: Point;
  tip: Point;
  half: number;
}

/** Three rows of points, from the back to the front. */
function crownTips({ colors }: ChaseLook, isCorner: boolean): CrownTip[] {
  // Both pieces begin in the same way, so that they fit together.
  const random = new Random('crown');
  const { width, tips } = CROWN;
  const rows = 3;
  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: tips / 2 }, (_, i): CrownTip => {
      const x = ((i + random.between(0.1, 0.9)) / (tips / 2)) * width;
      // At the corner, the points get lower and lean toward the open water.
      const bend = isCorner ? Math.max(0, (x - width * 0.62) / (width * 0.38)) : 0;
      const long = 62 + row * 6 + random.between(-8, 8);
      const lean = random.between(-0.32, 0.36) + bend * 0.95;
      const peak = 5 + row * 17 + random.between(0, 17) + bend ** 2 * 34;
      const tip = { x: x + Math.sin(lean) * 24 - bend * 26, y: peak };
      return {
        color: colors[row] ?? colors[0],
        tip,
        foot: { x: tip.x - Math.sin(lean) * long, y: tip.y + Math.cos(lean) * long },
        half: random.between(10, 17),
      };
    }),
  ).flat();
}

/** Points that stick out on one side come in again on the other, so that no seam can be seen. */
function repeatAcross(context: CanvasRenderingContext2D, isCorner: boolean, draw: () => void): void {
  for (const shift of isCorner ? [-CROWN.width, 0] : [-CROWN.width, 0, CROWN.width]) {
    context.save();
    context.translate(shift, 0);
    draw();
    context.restore();
  }
}

function crownPoint({ foot, tip, half }: CrownTip): { whole: Path2D; dark: Path2D } {
  const [dx, dy] = [tip.x - foot.x, tip.y - foot.y];
  const long = Math.hypot(dx, dy);
  const [across, up] = [{ x: -dy / long, y: dx / long }, { x: dx / long, y: dy / long }];
  const at = (side: number, height: number): [number, number] => [
    foot.x + across.x * side * half + up.x * height * long,
    foot.y + across.y * side * half + up.y * height * long,
  ];
  return {
    whole: polygon([at(-1, 0), at(-0.8, 0.62), at(0, 1), at(0.9, 0.52), at(1, 0)]),
    dark: polygon([at(0.1, 0), at(0.15, 0.6), at(0, 1), at(0.9, 0.52), at(1, 0)]),
  };
}

function paintCrown(
  context: CanvasRenderingContext2D,
  { colors, edge }: ChaseLook,
  tips: readonly CrownTip[],
  isCorner: boolean,
): void {
  const { width, height } = CROWN;
  context.lineJoin = 'round';
  const wall = context.createLinearGradient(0, 40, 0, height);
  colors.forEach((color, i) => wall.addColorStop(i / (colors.length - 1), color));
  repeatAcross(context, isCorner, () => {
    for (const tip of tips) {
      const { whole, dark } = crownPoint(tip);
      // Its foot is see-through, so that it melts into the ice below.
      const along = (color: string, solid: number, from: number, to: number): CanvasGradient => {
        const paint = context.createLinearGradient(tip.foot.x, tip.foot.y, tip.tip.x, tip.tip.y);
        paint.addColorStop(from, css(rgb(color), 0));
        paint.addColorStop(to, css(rgb(color), solid));
        return paint;
      };
      for (const paint of [along(tip.color, 1, 0, 0.55), along(edge, 0.6, 0.3, 1)]) {
        context.fillStyle = paint;
        context.fill(whole);
      }
      context.fillStyle = along('#1e3c82', 0.24, 0.1, 0.7);
      context.fill(dark);
      context.lineWidth = 1.5;
      context.strokeStyle = along(edge, 0.9, 0.3, 0.9);
      context.stroke(whole);
    }
  });
  context.globalCompositeOperation = 'destination-over';
  context.fillStyle = wall;
  // At the corner, it gets see-through toward the front of the wall.
  const strip = 4;
  for (let x = 0; x < width; x += strip) {
    context.globalAlpha = isCorner ? Math.min(1, Math.max(0, (width - 130 - x) / 160)) : 1;
    context.fillRect(x, CROWN_SOLID * 0.7, strip, height);
  }
  context.globalAlpha = 1;
  context.globalCompositeOperation = 'destination-out';
  const fade = context.createLinearGradient(0, CROWN_SOLID, 0, height);
  fade.addColorStop(0, 'rgba(0, 0, 0, 0)');
  fade.addColorStop(1, 'rgba(0, 0, 0, 1)');
  context.fillStyle = fade;
  context.fillRect(0, CROWN_SOLID, width, height);
}

function paintHonestCrown(context: CanvasRenderingContext2D, tips: readonly CrownTip[], isCorner: boolean): void {
  context.lineWidth = 1.2;
  context.globalAlpha = 0.7;
  context.strokeStyle = HONEST.edge;
  context.fillStyle = HONEST.background;
  repeatAcross(context, isCorner, () => {
    for (const tip of tips.filter((_, i) => i % 3 === 0)) {
      const { whole } = crownPoint(tip);
      context.fill(whole);
      context.stroke(whole);
    }
  });
}

/** One long crystal that looks to the right. */
function addSpike(kit: ArtKit, { colors, edge, tag }: ChaseLook, depth: number): Figure {
  const { width, height } = SPIKE;
  const middle = height / 2;
  const whole = polygon([[4, 8], [width - 46, 14], [width - 3, middle + 4], [width - 58, height - 14], [4, height - 6]]);
  const below = polygon([[4, middle + 4], [width - 50, middle], [width - 3, middle + 4], [width - 58, height - 14], [4, height - 6]]);
  return new Figure(kit, {
    tag,
    width,
    height,
    pivot: { x: 0, y: middle },
    depth,
    outline: whole,
    draw: (context) => {
      const ice = context.createLinearGradient(0, 0, width, 0);
      ice.addColorStop(0, colors[1] ?? colors[0]);
      ice.addColorStop(1, edge);
      context.fillStyle = ice;
      context.fill(whole);
      context.fillStyle = 'rgba(30, 60, 130, 0.2)';
      context.fill(below);
      context.lineJoin = 'round';
      context.lineWidth = 1.5;
      context.strokeStyle = css(rgb(edge), 0.9);
      context.stroke(whole);
    },
  });
}

/** One crystal or cloud of the wall. */
interface Tip {
  y: number;
  /** How far its point is behind the front, and how thick it is. */
  back: number;
  size: number;
  lean: number;
}

interface Row {
  color: string;
  /** Everything behind this line is filled. */
  solidFrom: number;
  tips: readonly Tip[];
}

/** Rows of tips, from the front to the inside. Each one covers a part of the row before. */
function rowsOf({ colors, shape }: ChaseLook): Row[] {
  const random = new Random(`${colors[0]} chase`);
  const isIce = shape === 'crystals';
  const count = isIce ? 9 : 7;
  const swingAt = (y: number): number => (SWING / 2) * (1 + Math.sin((y / REPEAT) * Math.PI * 4 + 1.2));
  return colors.map((color, row) => ({
    color,
    solidFrom: FRONT.width - row * ROW - UNEVEN - SWING - (isIce ? 60 : 50),
    tips: Array.from({ length: count }, (_, i) => {
      const y = ((i + random.between(0.15, 0.85)) / count) * REPEAT;
      return {
        y,
        back: row * ROW + swingAt(y) + random.between(0, UNEVEN),
        size: isIce ? random.between(26, 46) : random.between(44, 76),
        lean: random.between(-34, 34),
      };
    }),
  }));
}

/** A crystal has a bright side on top and a dark one below. */
function crystal({ y, back, size, lean }: Tip): { whole: Path2D; below: Path2D } {
  const point = FRONT.width - 4 - back;
  const foot = point - 150;
  const corners = {
    footTop: [foot, y - size],
    top: [point - 40, y - size * 0.62 + lean],
    tip: [point, y + lean * 1.25],
    bottom: [point - 52, y + size * 0.5 + lean],
    footBottom: [foot, y + size],
    ridge: [point - 46, y - size * 0.06 + lean],
    footRidge: [foot, y + size * 0.1],
  } as const;
  const trace = (...names: (keyof typeof corners)[]): Path2D => {
    const path = new Path2D();
    for (const name of names) path.lineTo(...corners[name]);
    path.closePath();
    return path;
  };
  return {
    whole: trace('footTop', 'top', 'tip', 'bottom', 'footBottom'),
    below: trace('footRidge', 'ridge', 'tip', 'bottom', 'footBottom'),
  };
}

function cloud({ y, back, size }: Tip): Path2D {
  const path = new Path2D();
  path.arc(FRONT.width - 6 - back - size, y, size, 0, Math.PI * 2);
  return path;
}

/** Calls `draw` for a tip, and again for every place where the pattern repeats. */
function repeat(tips: readonly Tip[], draw: (tip: Tip) => void): void {
  for (let copy = -1; copy <= FRONT.height / REPEAT; copy++) {
    for (const tip of tips) draw({ ...tip, y: tip.y + copy * REPEAT });
  }
}

function paintFront(context: CanvasRenderingContext2D, { shape, edge }: ChaseLook, rows: readonly Row[]): void {
  context.lineJoin = 'round';
  for (const { color, solidFrom, tips } of rows) {
    context.fillStyle = color;
    context.fillRect(0, 0, solidFrom, FRONT.height);
    repeat(tips, (tip) => {
      const right = FRONT.width - tip.back;
      const light = context.createLinearGradient(right - 130, 0, right, 0);
      light.addColorStop(0, css(rgb(edge), 0));
      light.addColorStop(1, css(rgb(edge), shape === 'crystals' ? 0.7 : 0.3));
      if (shape === 'clouds') {
        const puff = cloud(tip);
        for (const paint of [color, light]) {
          context.fillStyle = paint;
          context.fill(puff);
        }
        return;
      }
      const { whole, below } = crystal(tip);
      for (const paint of [color, light]) {
        context.fillStyle = paint;
        context.fill(whole);
      }
      context.fillStyle = 'rgba(30, 60, 130, 0.2)';
      context.fill(below);
      context.lineWidth = 1.5;
      context.strokeStyle = css(rgb(edge), 0.8);
      context.stroke(whole);
    });
  }
  // Deep inside, everything melts into one color.
  const inside = rgb(rows[rows.length - 1].color);
  const melting = context.createLinearGradient(0, 0, 130, 0);
  melting.addColorStop(0, css(inside, 1));
  melting.addColorStop(1, css(inside, 0));
  context.fillStyle = melting;
  context.fillRect(0, 0, 130, FRONT.height);
}

function paintHonestFront(context: CanvasRenderingContext2D, { shape, tag }: ChaseLook, rows: readonly Row[]): void {
  if (tag === 'theory') context.setLineDash([7, 6]);
  context.lineWidth = tag === 'theory' ? 2 : 1.2;
  context.globalAlpha = 0.7;
  context.strokeStyle = tag === 'theory' ? HONEST.dashes : HONEST.edge;
  context.fillStyle = HONEST.background;
  for (const { tips } of rows.slice(0, 2)) {
    repeat(tips, (tip) => {
      const outline = shape === 'clouds' ? cloud(tip) : crystal(tip).whole;
      context.fill(outline);
      context.stroke(outline);
    });
  }
}
