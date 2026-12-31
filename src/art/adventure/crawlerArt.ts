import type { Crawler } from '../../logic/adventure/crawler';
import { canSee } from '../../view';
import { DEPTH, type ArtKit, type Moment } from '../kit';
import type { Puffs } from '../puffs';
import { Figure } from './figure';
import type { CreatureLook } from './looks';
import { MoodSigns } from './moodSigns';
import { addMound } from './mound';

const SEGMENTS = 6;
/** Every piece of the tail repeats what the head did this much earlier, in seconds. */
const DELAY = 0.045;
/** Distance between two pieces when it lies on the ground. */
const GAP = 14;
/** It is drawn behind the ground, so the ground hides what is still below. */
export const BELOW_THE_GROUND = DEPTH.behindLand + 8;
const MOUND_WIDTH = 84;

/** Radius of one piece. The head is the largest. */
const radiusOf = (index: number, size: number): number => size * (index === 0 ? 0.82 : 0.74 - index * 0.075);

/** A long creature with a banded shell, and the heap of dust it pushes along. */
export class CrawlerArt {
  private readonly pieces: readonly Figure[];
  private readonly mound: Figure;
  private readonly signs: MoodSigns;
  /** Where the pieces are drawn. They glide to where they should be. */
  private readonly drawn: { x: number; y: number }[];
  /** The latest places of the head, with the newest first. */
  private trail: { x: number; y: number; age: number }[] = [];
  private untilPuff = 0;

  constructor(
    private readonly kit: ArtKit,
    private readonly crawler: Crawler,
    look: CreatureLook,
    private readonly puffs: Puffs,
    /** Should an arrow show that somebody can jump on it? */
    private readonly invites: () => boolean = () => false,
  ) {
    // The tail first, so that every piece lies on top of the one behind it.
    const pieces = Array.from({ length: SEGMENTS }, (_, i) => SEGMENTS - 1 - i).map((index) =>
      addPiece(kit, look, radiusOf(index, crawler.size), index === 0),
    );
    this.pieces = pieces.reverse();
    this.mound = addMound(kit, look, MOUND_WIDTH);
    this.signs = new MoodSigns(kit);
    this.drawn = this.pieces.map(() => ({ x: crawler.x, y: crawler.y }));
  }

  update(moment: Moment): void {
    const { seconds, time } = moment;
    const { crawler, kit } = this;
    const { x, y, mood, since } = crawler;
    const isInView = canSee(moment, x, 200);
    const ground = kit.terrain.groundY(x);
    this.signs.update(x, Math.min(y, ground) - 24, time, isInView && mood === 'warning', isInView ? crawler.stunnedFor : 0, this.invites() ? crawler.middle : undefined);

    const isDigging = mood === 'digging' || mood === 'warning';
    if (isInView && isDigging) this.heap(seconds, time, ground);
    else this.mound.hide();

    const isBelow = mood === 'hidden' || isDigging;
    if (!isInView || isBelow) {
      this.trail = [];
      this.drawn.forEach((spot) => Object.assign(spot, { x, y: ground + 40 }));
      this.pieces.forEach((piece) => piece.hide());
      return;
    }

    for (const spot of this.trail) spot.age += seconds;
    this.trail.unshift({ x, y, age: 0 });
    this.trail.length = Math.min(this.trail.length, 40);
    const isUpsideDown = mood === 'stunned';
    const flat = this.flatness;
    this.pieces.forEach((piece, index) => {
      const goal = mood === 'leaping' ? this.leapSpot(index) : this.restSpot(index, time, since);
      const spot = this.drawn[index]!;
      const speed = mood === 'leaping' ? 1 : 1 - Math.exp(-16 * seconds);
      spot.x += (goal.x - spot.x) * speed;
      spot.y += (goal.y - spot.y) * speed;
      piece.place({
        x: spot.x,
        // The feet of the picture stay where they are while the back goes down.
        y: spot.y + flat * radiusOf(index, crawler.size) * 0.6,
        turn: index === 0 && mood === 'leaping' ? this.leapTurn() : 0,
        scaleX: crawler.facing * (1 + flat * 0.35),
        scaleY: (isUpsideDown ? -1 : 1) * (1 - flat * 0.6),
      });
    });
  }

  /** Right after a jump on its back it is flat, and then it wobbles like jelly. Below zero it is tall. */
  private get flatness(): number {
    const { sinceBounce } = this.crawler;
    if (sinceBounce > 1.2 || this.kit.isStill()) return 0;
    return Math.exp(-5 * sinceBounce) * Math.cos(22 * sinceBounce);
  }

  /** In the air, the body follows the way of the head like a string of pearls. */
  private leapSpot(index: number): { x: number; y: number } {
    const wanted = index * DELAY;
    const spot = this.trail.find(({ age }) => age >= wanted);
    if (spot) return spot;
    const { x } = this.crawler;
    return { x, y: this.kit.terrain.groundY(x) + 30 + index * 8 };
  }

  private leapTurn(): number {
    const [now, before] = [this.trail[0], this.trail[2]];
    if (!now || !before) return 0;
    const rising = Math.max(-1, Math.min(1, (before.y - now.y) / 12));
    return -rising * 0.9 * this.crawler.facing;
  }

  /** On the ground it lies stretched out and breathes heavily. */
  private restSpot(index: number, time: number, since: number): { x: number; y: number } {
    const { x, y, facing, size, mood } = this.crawler;
    const { terrain } = this.kit;
    const lift = y - (terrain.groundY(x) - size * 0.6);
    const at = x - facing * index * GAP;
    const breath = this.kit.isStill() ? 0 : Math.sin(time * 9 - index * 0.8) * (mood === 'tired' ? 1.8 : 0.6);
    // The tail sinks into the ground first.
    const sink = mood === 'burrowing' ? Math.min(1, since * 3) * index * 5 : 0;
    const radius = radiusOf(index, size);
    return { x: at, y: terrain.groundY(at) - radius * 0.55 + lift + breath + sink };
  }

  private heap(seconds: number, time: number, ground: number): void {
    const { x, mood, since, facing } = this.crawler;
    const isStill = this.kit.isStill();
    const isWarning = mood === 'warning';
    const shake = isStill ? 0 : Math.sin(time * 70) * (isWarning ? 2.6 : 0.8);
    const size = isWarning ? 1 + since * 0.75 : Math.min(0.8, since * 3);
    this.mound.place({ x: x + shake, y: ground + 5, scaleX: facing * size, scaleY: size });
    this.untilPuff -= seconds;
    if (this.untilPuff > 0) return;
    this.untilPuff = isWarning ? 0.09 : 0.16;
    this.puffs.burst(x - facing * 14, ground, isWarning ? 0.3 : 0.08);
  }
}

function addPiece(kit: ArtKit, look: CreatureLook, radius: number, isHead: boolean): Figure {
  const room = radius * 2.8;
  const middle = room / 2;
  const shell = new Path2D();
  shell.ellipse(middle, middle, radius, radius * 0.86, 0, 0, Math.PI * 2);
  const net = new Path2D();
  net.ellipse(middle, middle, radius * 0.6, radius * 0.86, 0, 0, Math.PI * 2);
  net.ellipse(middle, middle, radius, radius * 0.4, 0, 0, Math.PI * 2);

  return new Figure(kit, {
    width: room,
    height: room,
    depth: BELOW_THE_GROUND,
    outline: shell,
    net,
    draw: (context) => {
      context.lineCap = 'round';
      context.lineWidth = Math.max(2, radius * 0.16);
      context.strokeStyle = look.outline;
      for (const side of [-0.5, 0.05, 0.55]) {
        context.beginPath();
        context.moveTo(middle + side * radius, middle + radius * 0.6);
        context.lineTo(middle + side * radius - radius * 0.18, middle + radius * 1.12);
        context.stroke();
      }
      if (isHead) paintJaw(context, look, middle, radius);
      context.lineWidth = 3;
      context.stroke(shell);
      paintBands(context, look, middle, radius);
      if (isHead) paintEyes(context, look, middle, radius);
    },
  });
}

/** Rings inside rings. Their center sits low, so the shell looks like a dome. */
function paintBands(
  context: CanvasRenderingContext2D,
  { shell, shine }: CreatureLook,
  middle: number,
  radius: number,
): void {
  shell.forEach((color, i) => {
    const t = i / shell.length;
    const wobble = 1 + 0.05 * Math.sin(i * 2.4);
    context.beginPath();
    context.ellipse(
      middle + radius * 0.1 * t,
      middle + radius * 0.24 * t,
      radius * (1 - t * 0.92) * wobble,
      radius * 0.86 * (1 - t * 0.92),
      0,
      0,
      Math.PI * 2,
    );
    context.fillStyle = color;
    context.fill();
  });
  context.beginPath();
  context.ellipse(middle, middle, radius * 0.9, radius * 0.76, 0, Math.PI * 1.02, Math.PI * 1.62);
  context.lineWidth = Math.max(1.5, radius * 0.1);
  context.strokeStyle = shine;
  context.stroke();
}

function paintJaw(
  context: CanvasRenderingContext2D,
  { shell, outline }: CreatureLook,
  middle: number,
  radius: number,
): void {
  for (const side of [-1, 1]) {
    context.beginPath();
    context.moveTo(middle + radius * 0.7, middle + side * radius * 0.42);
    context.quadraticCurveTo(
      middle + radius * 1.5,
      middle + side * radius * 0.55,
      middle + radius * 1.28,
      middle + side * radius * 0.04,
    );
    context.lineTo(middle + radius * 0.8, middle + side * radius * 0.12);
    context.closePath();
    context.lineWidth = 3;
    context.strokeStyle = outline;
    context.stroke();
    context.fillStyle = shell[4] ?? outline;
    context.fill();
  }
}

function paintEyes(
  context: CanvasRenderingContext2D,
  { light, outline }: CreatureLook,
  middle: number,
  radius: number,
): void {
  for (const [dx, dy, size] of [[0.42, -0.22, 0.24], [0.66, 0.08, 0.15]] as const) {
    context.beginPath();
    context.arc(middle + dx * radius, middle + dy * radius, size * radius, 0, Math.PI * 2);
    context.lineWidth = 2;
    context.strokeStyle = outline;
    context.stroke();
    context.fillStyle = light;
    context.fill();
  }
  context.beginPath();
  context.arc(middle + 0.49 * radius, middle - 0.2 * radius, radius * 0.1, 0, Math.PI * 2);
  context.fillStyle = outline;
  context.fill();
}
