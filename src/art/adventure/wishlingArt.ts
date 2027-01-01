import type Phaser from 'phaser';
import { SEED, WISHLING } from '../../config/adventureTuning';
import { clamp01, ramp } from '../../logic/ease';
import type { Wishling, WishlingMood } from '../../logic/adventure/wishling';
import { canSee } from '../../view';
import { css, mixColors, rgb } from '../color';
import { createGlow } from '../glow';
import { DEPTH, type ArtKit, type Moment } from '../kit';
import { Random } from '../random';
import { keepBright } from '../selfLit';
import { Figure } from './figure';
import type { CreatureLook } from './looks';
import { MoodSigns } from './moodSigns';

const LAYER = DEPTH.explorer - 4;
const HEAD = { room: 92, face: 11.5, fluff: 31 };
const STEM = { width: 26, height: 46 };
const FOOT = { width: 20, height: 12 };
/** So many seeds fly around after a pulse, or in every direction after a burst. */
const SEEDS = 22;
const FLOWERS = [-74, -46, -22, 27, 52, 81] as const;
/** When a seed has left the picture after a burst. In seconds. */
const FLIGHT = { burst: 0.75, far: 1.25 };

type Face = 'asleep' | 'awake' | 'holding' | 'ashamed' | 'happy';
const FACES: Readonly<Record<WishlingMood, Face>> = {
  rooted: 'asleep',
  waking: 'awake',
  toddling: 'awake',
  swelling: 'holding',
  bursting: 'holding',
  bald: 'ashamed',
  settling: 'ashamed',
  stunned: 'happy',
  friend: 'happy',
};

interface FlyingSeed {
  image: Phaser.GameObjects.Image;
  /** Its own number from 0 to 1, for everything that should not look the same. */
  luck: number;
  turn: number;
}

/** A dandelion with a small dark face, two feet, and a lot of seeds. */
export class WishlingArt {
  private readonly fluff: Figure;
  private readonly faces: Readonly<Record<Face, Figure>>;
  private readonly stem: Figure;
  private readonly feet: readonly [Figure, Figure];
  private readonly leaves: Figure;
  private readonly glow: Phaser.GameObjects.Image;
  private readonly reach: Phaser.GameObjects.Image;
  private readonly signs: MoodSigns;
  private readonly seeds: readonly FlyingSeed[];
  private readonly flowers: readonly { figure: Figure; x: number; size: number }[];
  /** How far the flowers have grown, from 0 to 1. They stay for the rest of the visit. */
  private bloom = 0;
  /** Counts its steps. */
  private step = 0;
  private before: number;

  constructor(
    private readonly kit: ArtKit,
    private readonly wishling: Wishling,
    look: CreatureLook,
    /** Should an arrow show that there is something to catch? */
    private readonly invites: () => boolean = () => false,
  ) {
    const { scene, stage, pictures } = kit;
    const light = Number.parseInt(look.light.slice(1), 16);
    this.before = wishling.x;
    this.glow = keepBright(stage.addPainted(createGlow(scene, light), LAYER - 1));
    this.reach = stage.addPainted(
      scene.add.image(0, 0, pictures.paint(240, 60, (pen) => paintReach(pen, look))).setVisible(false),
      DEPTH.onLand + 1,
    );
    const random = new Random(Math.round(wishling.x));
    this.flowers = FLOWERS.map((x, i) => ({
      figure: addFlower(kit, look, i),
      x: x + random.next() * 12 - 6,
      size: 0.75 + random.next() * 0.5,
    }));
    this.leaves = addLeaves(kit, look);
    this.feet = [addFoot(kit, look), addFoot(kit, look)];
    this.stem = addStem(kit, look);
    this.fluff = addFluff(kit, look);
    const faces = (['asleep', 'awake', 'holding', 'ashamed', 'happy'] as const).map((face) => [face, addFace(kit, look, face)] as const);
    this.faces = Object.fromEntries(faces) as Record<Face, Figure>;
    const seed = pictures.paint(22, 30, (pen) => paintSeed(pen, look));
    this.seeds = Array.from({ length: SEEDS }, (_, i) => ({
      image: keepBright(stage.addPainted(scene.add.image(0, 0, seed).setOrigin(0.5, 0.35).setVisible(false), DEPTH.air)),
      luck: random.next(),
      turn: ((i + random.next() * 0.6) / SEEDS) * Math.PI * 2,
    }));
    this.signs = new MoodSigns(kit);
  }

  update(moment: Moment): void {
    const { kit, wishling } = this;
    const { x, mood, since, facing, fluff, breath } = wishling;
    const { seconds, time } = moment;
    const isStill = kit.isStill();
    if (wishling.isFriend) this.bloom = Math.min(1, this.bloom + seconds / 2.6);
    const isInView = canSee(moment, x, 260);
    this.showFlowers(moment, isInView);
    if (!isInView) return this.hide();

    const ground = kit.terrain.groundY(x);
    this.step += Math.abs(x - this.before) / 15;
    this.before = x;
    // It sways in the wind while it sleeps, and waddles from one foot to the other while it walks.
    const breeze = isStill ? 0 : Math.sin(time * 1.3 + x) * 0.07 + moment.gust * 0.16;
    const isWalking = mood === 'toddling';
    const waddle = isWalking && !isStill ? Math.sin(this.step * Math.PI) * 0.17 : 0;
    const stretch = mood === 'waking' ? Math.sin(clamp01(since / WISHLING.wakingSeconds) * Math.PI) : 0;
    const shiver = mood === 'swelling' && !isStill ? Math.sin(time * 46) * (0.5 + breath * 2.2) : 0;
    const joy = mood === 'friend' && Math.abs(moment.explorer.x - x) < WISHLING.notices && !isStill ? Math.abs(Math.sin(time * 4.4)) * 5 : 0;
    const out = this.outOfGround(mood, since);
    const lean = breeze + waddle + (mood === 'bald' || mood === 'settling' ? facing * 0.2 : 0);
    const high = WISHLING.height + stretch * 9 + breath * 5 + joy - (mood === 'bald' ? 7 : 0);
    const head = { x: x + Math.sin(lean) * high + shiver, y: ground - Math.cos(lean) * high };

    this.stem.place({ x, y: ground + 1, turn: lean * 0.9, scaleX: facing, scaleY: high / WISHLING.height });
    this.leaves.place({ x, y: ground + 2, scaleX: 1 - out * 0.35, scaleY: 1 - out * 0.3 });
    this.feet.forEach((foot, i) => {
      const lift = isWalking ? Math.max(0, Math.sin(this.step * Math.PI + i * Math.PI)) * 7 : 0;
      foot.place({ x: x + (i === 0 ? -8 : 8) * out, y: ground + 7 - out * 7 - lift, scaleX: facing, alpha: out });
    });

    const size = (0.28 + 0.72 * fluff) * (1 + breath * 0.62 + stretch * 0.06);
    if (fluff > 0.03) this.fluff.place({ ...head, turn: lean + (isStill ? 0 : Math.sin(time * 0.7 + x) * 0.05), scaleX: size, scaleY: size, alpha: Math.min(1, fluff * 2.4) });
    else this.fluff.hide();
    const face = FACES[mood];
    for (const [name, figure] of Object.entries(this.faces)) {
      if (name !== face) figure.hide();
      else figure.place({ x: head.x + facing * 2, y: head.y, turn: lean * 0.6, scaleX: facing * (1 + breath * 0.12), scaleY: 1 + breath * 0.12 });
    }

    this.glow
      .setVisible(true)
      .setPosition(head.x, head.y)
      .setDisplaySize(130 + breath * 130, 130 + breath * 130)
      .setAlpha((0.16 + 0.2 * fluff + breath * 0.5) * (isStill ? 1 : 0.92 + 0.08 * Math.sin(time * 2.2 + x)));
    this.reach
      .setVisible(mood === 'swelling')
      .setPosition(x, ground + 2)
      .setScale((WISHLING.burstReach * 2) / 240, 0.8)
      .setAlpha(0.35 + breath * 0.6);
    this.signs.update(head.x, head.y - 30 - breath * 14, time, mood === 'swelling', 0, this.invites() ? x : undefined, wishling.hasSeedsInTheAir);
    this.showSeeds(moment, head);
  }

  /** How far its feet are out of the ground, from 0 to 1. */
  private outOfGround(mood: WishlingMood, since: number): number {
    if (mood === 'rooted' || mood === 'friend') return 0;
    if (mood === 'waking') return ramp(since, 0.45, WISHLING.wakingSeconds);
    return mood === 'settling' ? 1 - ramp(since, 0, WISHLING.settleSeconds) : 1;
  }

  /** After a burst, the seeds shoot away. After a pulse, they rise like the water of a slow fountain. */
  private showSeeds({ time }: Moment, head: { x: number; y: number }): void {
    const { mood, since, stunnedFor } = this.wishling;
    const isStill = this.kit.isStill();
    const burstFor = mood === 'bursting' ? since : mood === 'bald' ? since + WISHLING.burstSeconds : undefined;
    for (const { image, luck, turn } of this.seeds) {
      if (burstFor !== undefined && burstFor < FLIGHT.burst) {
        const gone = 1 - (1 - burstFor / FLIGHT.burst) ** 3;
        const far = 18 + gone * WISHLING.burstReach * FLIGHT.far * (0.75 + luck * 0.4);
        image
          .setVisible(true)
          .setPosition(head.x + Math.cos(turn) * far, head.y + Math.sin(turn) * far)
          .setRotation(turn + Math.PI / 2)
          .setScale(0.95)
          .setAlpha(1 - ramp(burstFor, FLIGHT.burst * 0.45, FLIGHT.burst));
      } else if (mood === 'stunned') {
        // Every seed goes up again and again, always on a way of its own.
        const pace = 0.14 + luck * 0.07;
        const way = (luck * 7 + (isStill ? 0.3 : since * pace)) % 1;
        const begins = ramp(since, luck * 0.5, luck * 0.5 + 0.5);
        const swing = isStill ? 0 : Math.sin(time * (0.9 + luck) + turn * 3);
        const high = way * (SEED.highest - 20) * begins;
        image
          .setVisible(true)
          .setPosition(head.x + (Math.cos(turn) * (20 + way * SEED.reach * 0.75) + swing * 14) * begins, head.y - high + 20 * (1 - begins))
          .setRotation(swing * 0.35)
          .setScale(0.9 + luck * 0.4)
          .setAlpha(Math.min(1, way * 6, (1 - way) * 3.5) * Math.min(1, stunnedFor * 1.4) * 0.95);
      } else image.setVisible(false);
    }
  }

  /** Where it has become a friend, flowers grow. */
  private showFlowers({ time }: Moment, isInView: boolean): void {
    const { x } = this.wishling;
    this.flowers.forEach(({ figure, x: aside, size }, i) => {
      const grown = ramp(this.bloom, i * 0.09, i * 0.09 + 0.5);
      if (!isInView || grown === 0) return figure.hide();
      const at = x + aside;
      const pop = grown * (1 + 0.22 * Math.sin(grown * Math.PI));
      figure.place({
        x: at,
        y: this.kit.terrain.groundY(at) + 2,
        turn: this.kit.isStill() ? 0 : Math.sin(time * 1.6 + i) * 0.08,
        scaleX: size * pop,
        scaleY: size * pop,
      });
    });
  }

  private hide(): void {
    for (const part of [this.fluff, this.stem, this.leaves, ...this.feet, ...Object.values(this.faces)]) part.hide();
    for (const { image } of this.seeds) image.setVisible(false);
    this.glow.setVisible(false);
    this.reach.setVisible(false);
    this.signs.hide();
  }
}

/** The color of the seeds: nearly white, with a breath of the light of this planet. */
const seedColor = (look: CreatureLook, share = 0.3): string => css(mixColors([255, 250, 242], rgb(look.light), share));

/** One seed: a thin stalk, and an umbrella of fine hairs. Its foot is at the bottom. */
export function paintSeed(pen: CanvasRenderingContext2D, look: CreatureLook): void {
  const [x, top, foot] = [11, 9, 27];
  pen.lineCap = 'round';
  for (const [width, color] of [[3.2, look.outline], [1.3, seedColor(look)]] as const) {
    pen.beginPath();
    pen.moveTo(x, foot);
    pen.lineTo(x, top + 2);
    for (let i = -3; i <= 3; i++) {
      const turn = (i / 3) * 1.15;
      pen.moveTo(x, top + 3);
      pen.lineTo(x + Math.sin(turn) * 9, top + 3 - Math.cos(turn) * 9);
    }
    pen.lineWidth = width;
    pen.strokeStyle = color;
    pen.globalAlpha = width > 2 ? 0.4 : 1;
    pen.stroke();
  }
  pen.globalAlpha = 1;
  pen.beginPath();
  pen.ellipse(x, foot, 1.9, 2.8, 0, 0, Math.PI * 2);
  pen.fillStyle = look.shell[1];
  pen.fill();
}

/** Two rows of hairs, each with a small star at its end. */
function addFluff(kit: ArtKit, look: CreatureLook): Figure {
  const { room, fluff } = HEAD;
  const middle = room / 2;
  const outline = new Path2D();
  outline.arc(middle, middle, fluff, 0, Math.PI * 2);
  const net = new Path2D();
  for (let i = 0; i < 16; i++) {
    const turn = (i / 16) * Math.PI * 2;
    net.moveTo(middle + Math.cos(turn) * 12, middle + Math.sin(turn) * 12);
    net.lineTo(middle + Math.cos(turn) * fluff, middle + Math.sin(turn) * fluff);
  }
  return new Figure(kit, {
    width: room,
    height: room,
    depth: LAYER + 1,
    outline,
    net,
    draw: (pen) => {
      const random = new Random(7);
      // A soft dark edge, so that it can be seen in front of any sky.
      const shade = pen.createRadialGradient(middle, middle, fluff * 0.3, middle, middle, fluff * 1.22);
      shade.addColorStop(0, css(rgb(look.outline), 0.5));
      shade.addColorStop(0.72, css(rgb(look.outline), 0.26));
      shade.addColorStop(1, css(rgb(look.outline), 0));
      pen.fillStyle = shade;
      pen.fillRect(0, 0, room, room);
      const ball = pen.createRadialGradient(middle - 7, middle - 9, 2, middle, middle, fluff);
      ball.addColorStop(0, css(rgb('#ffffff'), 0.72));
      ball.addColorStop(0.6, css(mixColors([255, 250, 242], rgb(look.light), 0.35), 0.42));
      ball.addColorStop(1, css(rgb(look.light), 0.1));
      pen.fillStyle = ball;
      pen.beginPath();
      pen.arc(middle, middle, fluff * 0.98, 0, Math.PI * 2);
      pen.fill();
      pen.lineCap = 'round';
      for (const [count, far, solid] of [[30, 0.72, 0.55], [42, 1, 0.95]] as const) {
        for (let i = 0; i < count; i++) {
          const turn = ((i + random.next() * 0.5) / count) * Math.PI * 2;
          const long = fluff * (far - 0.06 + random.next() * 0.12);
          const [x, y] = [middle + Math.cos(turn) * long, middle + Math.sin(turn) * long];
          pen.globalAlpha = solid;
          pen.strokeStyle = seedColor(look, 0.18 + random.next() * 0.3);
          pen.lineWidth = 0.7;
          pen.beginPath();
          pen.moveTo(middle + Math.cos(turn) * 9, middle + Math.sin(turn) * 9);
          pen.lineTo(x, y);
          for (const side of [-0.95, -0.45, 0, 0.45, 0.95]) {
            pen.moveTo(x, y);
            pen.lineTo(x + Math.cos(turn + side) * 5, y + Math.sin(turn + side) * 5);
          }
          pen.stroke();
        }
      }
      pen.globalAlpha = 1;
    },
  });
}

function addFace(kit: ArtKit, look: CreatureLook, face: Face): Figure {
  const size = HEAD.face * 2 + 8;
  const middle = size / 2;
  const outline = new Path2D();
  outline.arc(middle, middle, HEAD.face, 0, Math.PI * 2);
  return new Figure(kit, {
    width: size,
    height: size,
    depth: LAYER + 2,
    outline,
    draw: (pen) => {
      const skin = pen.createRadialGradient(middle - 3, middle - 4, 1, middle, middle, HEAD.face);
      skin.addColorStop(0, look.shell[1]);
      skin.addColorStop(1, look.shell[0]);
      pen.lineWidth = 2.6;
      pen.strokeStyle = look.outline;
      pen.stroke(outline);
      pen.fillStyle = skin;
      pen.fill(outline);
      paintExpression(pen, look, face, middle);
    },
  });
}

function paintExpression(pen: CanvasRenderingContext2D, look: CreatureLook, face: Face, middle: number): void {
  const eyes = [middle - 2.4, middle + 5.2];
  const y = middle - 0.8;
  pen.lineCap = 'round';
  pen.strokeStyle = look.light;
  pen.fillStyle = look.light;
  pen.lineWidth = 1.6;
  for (const x of eyes) {
    pen.beginPath();
    if (face === 'awake') {
      pen.ellipse(x, y, 2.2, 2.9, 0, 0, Math.PI * 2);
      pen.fill();
      continue;
    }
    // Closed in sleep they hang down, and closed with joy they point up.
    if (face === 'asleep') pen.arc(x, y - 0.6, 2.2, 0.15 * Math.PI, 0.85 * Math.PI);
    else if (face === 'happy') pen.arc(x, y + 1.4, 2.4, 1.12 * Math.PI, 1.88 * Math.PI);
    else if (face === 'holding') {
      const inward = x < middle ? 1 : -1;
      pen.moveTo(x - 2 * inward, y - 2);
      pen.lineTo(x + 1.4 * inward, y);
      pen.lineTo(x - 2 * inward, y + 2);
    } else {
      pen.moveTo(x - 1.9, y + 0.6);
      pen.lineTo(x + 1.9, y + (x < middle ? -0.6 : 0.6));
    }
    pen.stroke();
  }
  // Red cheeks, always.
  pen.fillStyle = css(rgb(look.shell[3]), 0.75);
  for (const x of [middle - 6, middle + 8]) {
    pen.beginPath();
    pen.arc(x, middle + 3.4, 1.7, 0, Math.PI * 2);
    pen.fill();
  }
  pen.beginPath();
  const mouth = middle + 1.4;
  if (face === 'happy') pen.arc(mouth, middle + 3.2, 2.5, 0.1 * Math.PI, 0.9 * Math.PI);
  else if (face === 'awake') pen.arc(mouth, middle + 3.4, 1.6, 0.1 * Math.PI, 0.9 * Math.PI);
  else if (face === 'ashamed') pen.arc(mouth, middle + 6.6, 2, 1.15 * Math.PI, 1.85 * Math.PI);
  else if (face === 'holding') pen.ellipse(mouth, middle + 4.6, 1.4, 1, 0, 0, Math.PI * 2);
  pen.lineWidth = 1.3;
  pen.strokeStyle = look.light;
  pen.stroke();
}

function addStem(kit: ArtKit, look: CreatureLook): Figure {
  const { width, height } = STEM;
  const line = new Path2D();
  line.moveTo(width / 2, height);
  line.bezierCurveTo(width / 2 + 5, height * 0.66, width / 2 - 5, height * 0.34, width / 2, 2);
  return new Figure(kit, {
    width,
    height,
    pivot: { x: width / 2, y: height },
    depth: LAYER,
    outline: line,
    isHollow: true,
    draw: (pen) => {
      pen.lineCap = 'round';
      for (const [wide, color] of [[7, look.outline], [3.8, look.shell[5]], [1.2, look.shell[3]]] as const) {
        pen.lineWidth = wide;
        pen.strokeStyle = color;
        pen.stroke(line);
      }
    },
  });
}

function addLeaves(kit: ArtKit, look: CreatureLook): Figure {
  const leaves = new Path2D('M36 20Q22 2 4 8Q16 12 20 20ZM36 20Q50 0 68 7Q56 11 52 20ZM36 20Q26 6 22 3Q34 4 38 20Z');
  return new Figure(kit, {
    width: 72,
    height: 24,
    pivot: { x: 36, y: 21 },
    depth: LAYER + 0.5,
    outline: leaves,
    draw: (pen) => {
      pen.lineJoin = 'round';
      pen.lineWidth = 3;
      pen.strokeStyle = look.outline;
      pen.stroke(leaves);
      pen.fillStyle = look.shell[5];
      pen.fill(leaves);
      pen.lineWidth = 1;
      pen.strokeStyle = css(rgb(look.shine), 0.7);
      pen.stroke(new Path2D('M8 9Q24 8 35 19M64 8Q48 8 37 19'));
    },
  });
}

function addFoot(kit: ArtKit, look: CreatureLook): Figure {
  const { width, height } = FOOT;
  const foot = new Path2D();
  foot.roundRect(3, 3, 14, 7.5, [5, 5, 3, 3]);
  return new Figure(kit, {
    width,
    height,
    pivot: { x: 9, y: height - 1.5 },
    depth: LAYER + 0.6,
    outline: foot,
    draw: (pen) => {
      pen.lineWidth = 3;
      pen.strokeStyle = look.outline;
      pen.stroke(foot);
      pen.fillStyle = look.shell[3];
      pen.fill(foot);
    },
  });
}

/** A few petals, and a heart that glows. */
function addFlower(kit: ArtKit, look: CreatureLook, index: number): Figure {
  const size = { width: 26, height: 30 };
  const [x, y] = [13, 10];
  const petals = new Path2D();
  const count = 5 + (index % 2);
  for (let i = 0; i < count; i++) {
    const turn = (i / count) * Math.PI * 2 - Math.PI / 2;
    petals.moveTo(x, y);
    petals.ellipse(x + Math.cos(turn) * 4.4, y + Math.sin(turn) * 4.4, 3.7, 2.5, turn, 0, Math.PI * 2);
  }
  const stalk = new Path2D(`M${x} 30Q${x + (index % 2 ? 4 : -4)} 20 ${x} ${y + 2}`);
  const outline = new Path2D();
  outline.addPath(stalk);
  outline.addPath(petals);
  return new Figure(kit, {
    ...size,
    pivot: { x, y: 30 },
    depth: DEPTH.onLand + 2,
    outline,
    isHollow: true,
    isSelfLit: true,
    draw: (pen) => {
      pen.lineCap = 'round';
      pen.lineWidth = 3.4;
      pen.strokeStyle = look.outline;
      pen.stroke(stalk);
      pen.stroke(petals);
      pen.lineWidth = 1.6;
      pen.strokeStyle = look.shell[5];
      pen.stroke(stalk);
      pen.fillStyle = index % 3 === 0 ? look.shell[3] : index % 3 === 1 ? look.shell[4] : seedColor(look, 0.5);
      pen.fill(petals);
      pen.beginPath();
      pen.arc(x, y, 2.3, 0, Math.PI * 2);
      pen.fillStyle = look.light;
      pen.fill();
    },
  });
}

/** Where it will hurt, drawn on the ground before it does. */
function paintReach(pen: CanvasRenderingContext2D, look: CreatureLook): void {
  const light = pen.createRadialGradient(120, 30, 10, 120, 30, 118);
  light.addColorStop(0, css(rgb(look.shell[3]), 0.5));
  light.addColorStop(1, css(rgb(look.shell[3]), 0));
  pen.save();
  pen.translate(0, 21);
  pen.scale(1, 0.24);
  pen.fillStyle = light;
  pen.fillRect(0, -60, 240, 240);
  pen.restore();
  pen.beginPath();
  pen.ellipse(120, 30, 117, 13, 0, 0, Math.PI * 2);
  pen.setLineDash([10, 8]);
  pen.lineWidth = 2.6;
  pen.strokeStyle = look.light;
  pen.stroke();
}
