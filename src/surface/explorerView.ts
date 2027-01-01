import type Phaser from 'phaser';
import { FLY, MOVE, SWIM } from '../config/tuning';
import { drawAstronaut, IDLE_HANDS, PAINTED_SUIT, tilted, WIRE_SUIT, type AstronautColors, type Hands, type Pose } from '../art/astronaut';
import type { Point } from '../art/field';
import { DEPTH, type ArtKit } from '../art/kit';
import type { Explorer, ExplorerNews } from './explorer';

/** The picture is redrawn every frame at twice its size, to keep it sharp. */
const SCALE = 2;
const PICTURE = { width: 110, height: 100, feetX: 55, feetY: 92 };
const SCARF_PIECES = 7;
const SCARF_PIECE_LENGTH = 4.2;
/** The share of its speed that the scarf keeps in a sixtieth of a second. */
const SCARF_KEEPS = 0.9;

/** Strokes per second: while floating, and how many more at full speed. */
const STROKES = { floating: 0.45, more: 0.6 };
/** How far the wings are open while the boots stand on a deck. */
const WINGS_FOLDED = 0.3;
/** The body leans this share of the way toward where it swims. */
const LEANS = 0.82;

/** Arms up, one small hop, and down again. Times in seconds, the height in pixels. */
const CHEER = { seconds: 1.5, armsUp: 0.16, armsDown: 0.3, hopAt: 0.1, hopSeconds: 0.5, hop: 16 };
/** How much stays of the shock of a hit after a second. It is gone after about a third of one. */
const FLINCH_FADES = 9;
/** Sinking to the ground takes a little less time than the last moment before the picture gets dark. */
const FAINT_SECONDS = 0.48;
/** In water or in the air, a body without strength sinks this far. */
const FAINT_SINKS = 22;

/** How somebody can stand on a photo. */
export const PHOTO_POSES = ['stand', 'cheer', 'sit', 'jump', 'point'] as const;
export type PhotoPose = (typeof PHOTO_POSES)[number];
/** A cushion is this thick. */
const CUSHION_LIFT = 5;
/** In the air for a photo, for as long as you want. */
const PHOTO_JUMP = 34;

/** What the figure did in this frame that makes a sound. "tap" is the tool that hits the machine. */
export type FigureNews = 'step' | 'stroke' | 'tap' | undefined;

/** Something short that the hands do. */
export type Gesture = 'send' | 'visor' | 'grab' | 'reach' | 'read';
/** How long each of them takes, and how much of that the arm needs to get there. In seconds. */
const GESTURES: Readonly<Record<Gesture, { seconds: number; starts: number; ends: number }>> = {
  send: { seconds: 0.62, starts: 0.07, ends: 0.34 },
  visor: { seconds: 0.68, starts: 0.14, ends: 0.24 },
  grab: { seconds: 0.5, starts: 0.1, ends: 0.24 },
  reach: { seconds: 1.15, starts: 0.2, ends: 0.4 },
  /** A short look into the book: what you have just found is written down. */
  read: { seconds: 1.5, starts: 0.22, ends: 0.3 },
};
const GESTURE_NAMES = Object.keys(GESTURES) as Gesture[];
/** Hits per second with the wrench, and how much of that time the tool goes up. */
const HITS = { perSecond: 2.5, goesUp: 0.62 };
/** Into the ship and out of it: how long the jump takes, how high it goes, and where the hatch is. */
const HATCH = { seconds: 0.62, hop: 34, above: 50, size: 0.3 };
/** In seconds. */
const BOOK_STAYS = 0.3;
/** Something closer than this needs no turn of the body. In pixels. */
const LOOKS_FROM = 14;
/** This many times as fast as soon as somebody wants to walk. */
const HURRIES = 2.6;
/** Getting up again takes its time. */
const GETS_UP_SECONDS = 0.95;

/** What the figure needs to know besides where the explorer is. */
export interface Doing {
  isScanning: boolean;
  /** Repairs something, down on one knee. */
  isWorking?: boolean;
  /** Turns something heavy with both hands. */
  isPushing?: boolean;
  /** Where the thing is that the hands work on. The figure turns to it. */
  looksAt?: number | undefined;
  /** 0 is standing, 1 is sitting down. */
  rest: number;
  /** The wind, from 0 to 1. Below zero it blows to the left. */
  gust: number;
  /** Right after a hit, the figure blinks: nothing can hurt it for a moment. */
  isBlinking?: boolean;
  /** Somebody else does the flying, so the figure just sits there. */
  isRiding?: boolean;
  /** Both hands hold on to something above, and the legs dangle. */
  isHanging?: boolean;
  /** 0 is standing next to it, and 1 is sitting on a cushion with a cup of tea. */
  tea?: number;
}

/**
 * Painting the figure is the most work in a frame. On a fast screen, every second
 * frame is enough for that. It still moves in every single one.
 */
const SHORTEST_PAINT = 1 / 75;

/** Turns what the explorer does into a living figure. */
export class ExplorerView {
  private readonly painted: Phaser.Textures.CanvasTexture;
  private readonly honest: Phaser.Textures.CanvasTexture;
  private readonly images: Phaser.GameObjects.Image[];
  private readonly pose: Required<Pose>;
  /** The scarf in world coordinates, so it lags behind when you move. */
  private readonly scarf: (Point & { oldX: number; oldY: number })[] = [];
  /** Seconds since the arms went up. */
  private cheeredFor = Infinity;
  private fainting: Phaser.Tweens.Tween | undefined;
  private hasTea = false;
  /** How far the arms are up, because they hold on to something. */
  private hangs = 0;
  /** How high it jumps for a photo right now. */
  private photoLift = 0;
  /** Seconds since the figure was last painted. */
  private paintedAgo = Infinity;
  /** What the hands do right now, and for how long already. */
  private gesture: { name: Gesture; age: number } | undefined;
  private readonly hands: Hands = { ...IDLE_HANDS };
  /** Where the wrench is in its way up and down, from 0 to 1. */
  private hitAt = 0;
  /** The way between the ground and the hatch of the ship: 0 is on the ground, and 1 is inside. */
  private aboard = 0;
  private boarding: Phaser.Tweens.Tween | undefined;
  private shipX = 0;
  /** The direction to the thing that the hands work on. */
  private turnedTo: -1 | 1 | undefined;
  /** Length of the frame before this one. */
  private lastFrame = 1 / 60;

  constructor(
    private readonly kit: ArtKit,
    private readonly explorer: Explorer,
    private readonly suit: AstronautColors = PAINTED_SUIT,
  ) {
    const { stage, scene } = kit;
    const width = PICTURE.width * SCALE;
    const height = PICTURE.height * SCALE;
    this.painted = kit.pictures.canvas(width, height);
    this.honest = kit.pictures.canvas(width, height);
    const add = (texture: Phaser.Textures.CanvasTexture): Phaser.GameObjects.Image =>
      scene.add
        .image(0, 0, texture.key)
        .setOrigin(PICTURE.feetX / PICTURE.width, PICTURE.feetY / PICTURE.height)
        .setScale(1 / SCALE);
    this.images = [
      stage.addPainted(add(this.painted), DEPTH.explorer),
      stage.addHonest(add(this.honest), DEPTH.explorer),
    ];

    const gravity = explorer.body.gravity / MOVE.gravityAtOneG;
    this.pose = {
      step: 0,
      pace: 0,
      air: 0,
      fall: 0,
      squash: 0,
      weight: Math.min(1, Math.max(0, (gravity - 0.55) / 1.6)),
      scan: 0,
      rest: 0,
      swim: 0,
      tilt: 0,
      cheer: 0,
      flinch: 0,
      faint: 0,
      cup: 0,
      hands: this.hands,
      wings: kit.terrain.sky ? WINGS_FOLDED : 0,
      time: 0,
      scarf: [],
    };
    this.resetScarf();
  }

  /** Where it looks: to its work, or to where it walks. */
  get facing(): -1 | 1 {
    return this.turnedTo ?? this.explorer.walker.facing;
  }

  /** One short movement of the hands. */
  gestureWith(name: Gesture): void {
    // A hand that is at the helmet is not pulled away by the next shard.
    if (this.gesture && name === 'grab') return;
    this.gesture = { name, age: 0 };
  }

  /** The window is closed again. The small book stays in the hands for a moment, and then it goes away. */
  closeBook(): void {
    const { seconds, ends } = GESTURES.read;
    this.gesture = { name: 'read', age: seconds - ends - BOOK_STAYS };
  }

  /** A small jump into the hatch of the ship. */
  climbIn(shipX: number, then: () => void): void {
    this.goThroughHatch(shipX, 1, then);
  }

  /** And out of it again, after the landing. */
  climbOut(shipX: number, after: number): void {
    this.aboard = 1;
    this.shipX = shipX;
    this.place();
    this.goThroughHatch(shipX, 0, () => {}, after);
  }

  private goThroughHatch(shipX: number, aboard: 0 | 1, then: () => void, after = 0): void {
    this.shipX = shipX;
    this.boarding?.remove();
    this.boarding = this.kit.scene.tweens.add({
      targets: this,
      aboard,
      delay: after * 1000,
      duration: HATCH.seconds * 1000,
      ease: 'Sine.easeInOut',
      onUpdate: () => this.place(),
      onComplete: () => {
        this.boarding = undefined;
        this.aboard = aboard;
        this.place();
        then();
      },
    });
  }

  /** That hurt! The figure bends its knees and its head snaps back for a moment. */
  flinch(): void {
    this.pose.squash = 0.9;
    this.pose.flinch = 1;
  }

  /** Something went really well. The boots stay where they are, only the picture hops. */
  cheer(): void {
    this.cheeredFor = 0;
  }

  /** No hearts left. The figure sinks to the ground on its own, also while the game waits. */
  fall(): void {
    this.cheeredFor = Infinity;
    this.fainting?.remove();
    for (const image of this.images) image.setAlpha(1);
    this.fainting = this.kit.scene.tweens.add({
      targets: this.pose,
      faint: 1,
      squash: 0,
      flinch: 0,
      pace: 0,
      scan: 0,
      cheer: 0,
      duration: this.kit.isStill() ? 1 : FAINT_SECONDS * 1000,
      ease: 'Quad.easeIn',
      onUpdate: () => {
        this.place();
        this.paint();
      },
    });
  }

  /** Awake again. First on the knees, and then slowly on both feet. */
  getUp(): void {
    this.fainting?.remove();
    this.fainting = this.kit.scene.tweens.add({
      targets: this.pose,
      faint: 0,
      delay: this.kit.isStill() ? 0 : 260,
      duration: this.kit.isStill() ? 1 : GETS_UP_SECONDS * 1000,
      ease: 'Sine.easeInOut',
      onComplete: () => (this.fainting = undefined),
    });
  }

  /** Somebody wants to walk already. Then nobody has to wait for the end of a movement. */
  private hurry(): void {
    if (this.fainting) this.fainting.timeScale = HURRIES;
    if (this.boarding && this.aboard === 1) this.goThroughHatch(this.shipX, 0, () => {});
  }

  /** While a window is open, only the book in the hands goes on. */
  wait(seconds: number, isReading: boolean): void {
    const { hands, pose } = this;
    const wanted = isReading ? 1 : 0;
    if (!isReading && hands.read < 0.01) return;
    const share = 1 - Math.exp(-9 * seconds);
    pose.time += seconds;
    hands.read += (wanted - hands.read) * share;
    pose.pace += (0 - pose.pace) * share;
    this.moveScarf(seconds, 0.2);
    this.place();
    this.paint();
  }

  /** For a photo: it takes this pose and keeps it. In the water and in the air, it goes on floating. */
  strike(wanted: PhotoPose, seconds: number): void {
    const { pose } = this;
    // Whoever drinks tea stays on the cushion, until they ask for another pose.
    const kind = this.hasTea && wanted === 'stand' ? 'sit' : wanted;
    pose.cup = this.hasTea && kind === 'sit' ? 1 : 0;
    const share = 1 - Math.exp(-11 * seconds);
    const toward = (now: number, goal: number): number => now + (goal - now) * share;
    pose.time += seconds;
    pose.pace = toward(pose.pace, 0);
    pose.squash = toward(pose.squash, 0);
    pose.flinch = toward(pose.flinch, 0);
    for (const name of Object.keys(this.hands) as (keyof Hands)[]) this.hands[name] = toward(this.hands[name], 0);
    pose.cheer = toward(pose.cheer, kind === 'cheer' ? 1 : 0);
    pose.rest = toward(pose.rest, kind === 'sit' ? 1 : 0);
    pose.scan = toward(pose.scan, kind === 'point' ? 1 : 0);
    pose.air = toward(pose.air, kind === 'jump' ? 1 : 0);
    pose.fall = toward(pose.fall, kind === 'jump' ? -0.5 : 0);
    const isOnGround = pose.swim < 0.5 && this.explorer.walker.standingOn !== null;
    this.photoLift = toward(this.photoLift, kind === 'jump' && isOnGround ? PHOTO_JUMP : 0);
    this.moveScarf(seconds, 0.3);
    this.place();
    for (const image of this.images) image.setAlpha(1);
    this.paint();
  }

  /** The scarf must not stretch across the world when the explorer is moved. */
  resetScarf(): void {
    const { drawX: x, drawY: y } = this.explorer;
    this.scarf.length = 0;
    for (let i = 0; i < SCARF_PIECES; i++) this.scarf.push({ x, y: y - 36, oldX: x, oldY: y - 36 });
  }

  /** @returns what just happened: a boot touched the ground, or the arms pushed the water back. */
  update(seconds: number, news: ExplorerNews, { isScanning, isWorking = false, isPushing = false, looksAt, rest, gust, isBlinking, isRiding = false, isHanging = false, tea = 0 }: Doing): FigureNews {
    const { pose, explorer } = this;
    this.photoLift = 0;
    const { walker, body } = explorer;
    const { isFlying } = explorer;
    // In thick air, the body moves just like under water.
    const swimming = explorer.isSwimming || isFlying;
    const jumping = walker.standingOn === null && !swimming && !isRiding;
    const { across } = isFlying ? FLY : SWIM;
    const speed = swimming ? Math.hypot(walker.vx, walker.vy) / across : Math.abs(walker.vx) / body.walkSpeed;
    const pace = isRiding ? 0 : Math.min(1, speed);
    const toward = (now: number, goal: number, speed: number): number =>
      now + (goal - now) * (1 - Math.exp(-speed * seconds));

    const away = (looksAt ?? walker.x) - walker.x;
    // Right in front of it, every direction is fine.
    this.turnedTo = Math.abs(away) > LOOKS_FROM ? (away > 0 ? 1 : -1) : undefined;
    if (walker.vx !== 0) this.hurry();

    pose.time += seconds;
    pose.pace = toward(pose.pace, jumping ? 0.2 : pace, 14);
    pose.air = toward(pose.air, jumping ? 1 : 0, jumping ? 16 : 26);
    pose.fall = toward(pose.fall, Math.max(-1, Math.min(1, walker.vy / MOVE.takeoffSpeed)), 10);
    pose.scan = toward(pose.scan, isScanning ? 1 : 0, 12);
    if (news.landingSpeed > MOVE.softLanding) pose.squash = Math.min(1, news.landingSpeed / 520);
    pose.squash = toward(pose.squash, 0, 9);
    pose.flinch = toward(pose.flinch, 0, FLINCH_FADES);
    this.cheeredFor += seconds;
    const { armsUp, armsDown } = CHEER;
    this.hangs = toward(this.hangs, isHanging ? 1 : 0, 14);
    pose.cheer = Math.max(this.hangs, smooth(Math.min(this.cheeredFor / armsUp, (CHEER.seconds - this.cheeredFor) / armsDown)));
    pose.rest = toward(pose.rest, isRiding ? 1 : Math.max(rest, tea), 12);
    this.hasTea = tea > 0.6;
    pose.cup = Number(this.hasTea);
    const hasHit = this.moveHands(seconds, isWorking, isPushing, toward);
    pose.swim = toward(pose.swim, swimming ? 1 : 0, 10);
    if (this.kit.terrain.sky) pose.wings = toward(pose.wings, isFlying ? 1 : WINGS_FOLDED, 9);
    // 0 is up, half of pi is forward, and pi is straight down.
    const heading = Math.atan2(Math.abs(walker.vx), -walker.vy);
    pose.tilt = toward(pose.tilt, swimming ? heading * LEANS * pace : 0, swimming ? 6 : 14);

    // Light worlds give long, slow steps and heavy ones give short, quick steps.
    const cycleLength = 92 - pose.weight * 34;
    const before = pose.step;
    if (swimming) pose.step = (pose.step + (STROKES.floating + STROKES.more * pace) * seconds) % 1;
    else if (!jumping && !isRiding) pose.step = (pose.step + (Math.abs(walker.vx) * seconds) / cycleLength) % 1;
    const isHalfway = Math.floor(before * 2) !== Math.floor(pose.step * 2);

    this.moveScarf(seconds, gust);
    this.place();
    const blink = this.kit.isStill() ? 0.55 : 0.6 + 0.4 * Math.sign(Math.sin(pose.time * 24));
    for (const image of this.images) image.setAlpha(isBlinking ? blink : 1);
    this.paintedAgo += seconds;
    if (this.paintedAgo >= SHORTEST_PAINT) {
      this.paintedAgo = 0;
      this.paint();
    }
    if (hasHit) return 'tap';
    // Wings make no sound.
    if (!isHalfway || jumping || isFlying || isRiding) return undefined;
    // In a stroke, only the half that pushes can be heard.
    if (swimming) return pace > 0.5 && pose.step < 0.5 ? 'stroke' : undefined;
    return pace > 0.15 ? 'step' : undefined;
  }

  /** @returns true in the moment when the tool hits the machine */
  private moveHands(seconds: number, isWorking: boolean, isPushing: boolean, toward: (now: number, goal: number, speed: number) => number): boolean {
    const { hands } = this;
    hands.work = toward(hands.work, isWorking ? 1 : 0, 13);
    hands.kneel = toward(hands.kneel, isWorking ? 1 : 0, 11);
    hands.push = toward(hands.push, isPushing ? 1 : 0, 11);
    let hasHit = false;
    if (isWorking) {
      const before = this.hitAt;
      this.hitAt = (before + seconds * HITS.perSecond) % 1;
      // Slowly up, and then down with a swing.
      const { goesUp } = HITS;
      const t = this.hitAt;
      hands.swing = t < goesUp ? 1 - smooth(t / goesUp) : ((t - goesUp) / (1 - goesUp)) ** 2;
      hasHit = this.hitAt < before;
    } else this.hitAt = 0;
    const { gesture } = this;
    if (gesture) gesture.age += seconds;
    for (const name of GESTURE_NAMES) {
      const { seconds: lasts, starts, ends } = GESTURES[name];
      const age = gesture?.name === name ? gesture.age : Infinity;
      hands[name] = age > lasts ? toward(hands[name], 0, 14) : smooth(Math.min(age / starts, (lasts - age) / ends));
      if (age > lasts && gesture?.name === name) this.gesture = undefined;
    }
    return hasHit;
  }

  /** Each piece keeps moving on its own and is then pulled back to its neighbor. */
  private moveScarf(seconds: number, gust: number): void {
    const { drawX, drawY, body } = this.explorer;
    const { scarf, pose } = this;
    // Air is no water, even if it carries the body.
    const swim = this.kit.terrain.sky ? 0 : pose.swim;
    // Never zero, because the length of a frame is also used to divide.
    const dt = Math.max(1 / 1000, Math.min(seconds, 1 / 30));
    // The same flowing scarf at any frame rate.
    const keep = (SCARF_KEEPS - swim * 0.12) ** (dt * 60) * (dt / this.lastFrame);
    this.lastFrame = dt;
    const breeze = Math.sin(pose.time * 2.1) * 60 + Math.sin(pose.time * 5.3) * 45;
    // Without wind, or for less motion, it just hangs there.
    const isStill = this.kit.isStill() || this.kit.planet.isAirless;
    const flutter = isStill ? 0 : (90 + Math.abs(gust) * 520) * (1 - swim * 0.6);
    const wind = isStill ? 0 : (breeze + gust * (620 + Math.sin(pose.time * 17) * 210)) * (1 - swim);
    // Under water it floats, and almost weighs nothing.
    const weight = body.gravity * 0.3 * (1 - swim * 1.08);
    const neck = tilted({ x: -4, y: -35.5 }, pose.tilt);
    scarf.forEach((piece, i) => {
      if (i === 0) {
        piece.x = drawX + this.facing * (neck.x - pose.rest * 5);
        piece.y = drawY + neck.y + pose.squash * 7 + pose.rest * 12;
        return;
      }
      const dx = (piece.x - piece.oldX) * keep;
      const dy = (piece.y - piece.oldY) * keep;
      piece.oldX = piece.x;
      piece.oldY = piece.y;
      piece.x += dx + (wind - this.facing * 130) * dt * dt * (i / 2);
      piece.y += dy + (weight + Math.sin(pose.time * 7 + i) * flutter) * dt * dt;
      const last = scarf[i - 1];
      const gapX = piece.x - last.x;
      const gapY = piece.y - last.y;
      const gap = Math.hypot(gapX, gapY) || 1;
      piece.x = last.x + (gapX / gap) * SCARF_PIECE_LENGTH;
      piece.y = last.y + (gapY / gap) * SCARF_PIECE_LENGTH;
    });
    pose.scarf = scarf.map(({ x, y }) => ({ x: (x - drawX) * this.facing, y: y - drawY }));
  }

  private place(): void {
    const { drawX, drawY } = this.explorer;
    const { swim, pace, time, faint } = this.pose;
    const bob = this.kit.isStill() ? 0 : Math.sin(time * 1.9) * 2.4 * swim * (1 - pace);
    for (const image of this.images) {
      const { aboard } = this;
      const jump = aboard * HATCH.above + HATCH.hop * 4 * aboard * (1 - aboard);
      image.setPosition(drawX + (this.shipX - drawX) * aboard, drawY + bob - jump - this.hop - this.photoLift - this.pose.cup * CUSHION_LIFT + faint * swim * FAINT_SINKS).setFlipX(this.facing < 0);
      // It gets smaller on its way through the hatch, and then it is gone.
      image.setScale((1 - (1 - HATCH.size) * aboard) / SCALE).setVisible(aboard < 0.97);
      image.setOrigin(
        this.facing < 0 ? 1 - PICTURE.feetX / PICTURE.width : PICTURE.feetX / PICTURE.width,
        PICTURE.feetY / PICTURE.height,
      );
    }
  }

  /** How high the picture is above the boots right now. Nobody hops in the water, or with less motion. */
  private get hop(): number {
    const t = (this.cheeredFor - CHEER.hopAt) / CHEER.hopSeconds;
    if (t <= 0 || t >= 1 || this.kit.isStill()) return 0;
    return CHEER.hop * 4 * t * (1 - t) * (1 - this.pose.swim) * (1 - this.pose.air);
  }

  private paint(): void {
    const amount = this.kit.stage.realityAmount;
    if (amount < 1) this.redraw(this.painted, this.suit);
    if (amount > 0) this.redraw(this.honest, WIRE_SUIT);
  }

  private redraw(texture: Phaser.Textures.CanvasTexture, colors: AstronautColors): void {
    const { context } = texture;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, texture.width, texture.height);
    context.setTransform(SCALE, 0, 0, SCALE, PICTURE.feetX * SCALE, PICTURE.feetY * SCALE);
    drawAstronaut(context, this.pose, colors);
    texture.refresh();
  }
}

function smooth(value: number): number {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}
