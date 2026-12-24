import type Phaser from 'phaser';
import { MOVE } from '../config/tuning';
import { drawAstronaut, PAINTED_SUIT, WIRE_SUIT, type AstronautColors, type Pose } from '../art/astronaut';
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

/** What the figure needs to know besides where the explorer is. */
export interface Doing {
  isScanning: boolean;
  /** 0 is standing, 1 is sitting down. */
  rest: number;
  /** The wind, from 0 to 1. */
  gust: number;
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
  private readonly pose: Pose;
  /** The scarf in world coordinates, so it lags behind when you move. */
  private readonly scarf: (Point & { oldX: number; oldY: number })[] = [];
  /** Seconds since the figure was last painted. */
  private paintedAgo = Infinity;
  /** Length of the frame before this one. */
  private lastFrame = 1 / 60;

  constructor(
    private readonly kit: ArtKit,
    private readonly explorer: Explorer,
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
      time: 0,
      scarf: [],
    };
    this.resetScarf();
  }

  /** The explorer has climbed into the ship. */
  hide(): void {
    for (const image of this.images) image.setVisible(false);
  }

  /** The scarf must not stretch across the world when the explorer is moved. */
  resetScarf(): void {
    const { drawX: x, drawY: y } = this.explorer;
    this.scarf.length = 0;
    for (let i = 0; i < SCARF_PIECES; i++) this.scarf.push({ x, y: y - 36, oldX: x, oldY: y - 36 });
  }

  /** @returns true at the moment a boot touches the ground. */
  update(seconds: number, news: ExplorerNews, { isScanning, rest, gust }: Doing): boolean {
    const { pose, explorer } = this;
    const { walker, body } = explorer;
    const flying = walker.standingOn === null;
    const pace = Math.min(1, Math.abs(walker.vx) / body.walkSpeed);
    const toward = (now: number, goal: number, speed: number): number =>
      now + (goal - now) * (1 - Math.exp(-speed * seconds));

    pose.time += seconds;
    pose.pace = toward(pose.pace, flying ? 0.2 : pace, 14);
    pose.air = toward(pose.air, flying ? 1 : 0, flying ? 16 : 26);
    pose.fall = toward(pose.fall, Math.max(-1, Math.min(1, walker.vy / MOVE.takeoffSpeed)), 10);
    pose.scan = toward(pose.scan, isScanning ? 1 : 0, 12);
    if (news.landingSpeed > MOVE.softLanding) pose.squash = Math.min(1, news.landingSpeed / 520);
    pose.squash = toward(pose.squash, 0, 9);
    pose.rest = toward(pose.rest, rest, 12);

    // Light worlds give long, slow steps and heavy ones give short, quick steps.
    const cycleLength = 92 - pose.weight * 34;
    const before = pose.step;
    if (!flying) pose.step = (pose.step + (Math.abs(walker.vx) * seconds) / cycleLength) % 1;
    const stepped = !flying && pace > 0.15 && Math.floor(before * 2) !== Math.floor(pose.step * 2);

    this.moveScarf(seconds, gust);
    this.place();
    this.paintedAgo += seconds;
    if (this.paintedAgo >= SHORTEST_PAINT) {
      this.paintedAgo = 0;
      this.paint();
    }
    return stepped;
  }

  /** Each piece keeps moving on its own and is then pulled back to its neighbor. */
  private moveScarf(seconds: number, gust: number): void {
    const { drawX, drawY, walker, body } = this.explorer;
    const { scarf, pose } = this;
    // Never zero, because the length of a frame is also used to divide.
    const dt = Math.max(1 / 1000, Math.min(seconds, 1 / 30));
    // The same flowing scarf at any frame rate.
    const keep = SCARF_KEEPS ** (dt * 60) * (dt / this.lastFrame);
    this.lastFrame = dt;
    const breeze = Math.sin(pose.time * 2.1) * 60 + Math.sin(pose.time * 5.3) * 45;
    const isStill = this.kit.isStill();
    const flutter = isStill ? 0 : 90 + gust * 520;
    const wind = isStill ? 0 : breeze + gust * (620 + Math.sin(pose.time * 17) * 210);
    scarf.forEach((piece, i) => {
      if (i === 0) {
        piece.x = drawX - walker.facing * (4 + pose.rest * 5);
        piece.y = drawY - 35.5 + pose.squash * 7 + pose.rest * 12;
        return;
      }
      const dx = (piece.x - piece.oldX) * keep;
      const dy = (piece.y - piece.oldY) * keep;
      piece.oldX = piece.x;
      piece.oldY = piece.y;
      piece.x += dx + (wind - walker.facing * 130) * dt * dt * (i / 2);
      piece.y += dy + (body.gravity * 0.3 + Math.sin(pose.time * 7 + i) * flutter) * dt * dt;
      const last = scarf[i - 1];
      const gapX = piece.x - last.x;
      const gapY = piece.y - last.y;
      const gap = Math.hypot(gapX, gapY) || 1;
      piece.x = last.x + (gapX / gap) * SCARF_PIECE_LENGTH;
      piece.y = last.y + (gapY / gap) * SCARF_PIECE_LENGTH;
    });
    pose.scarf = scarf.map(({ x, y }) => ({ x: (x - drawX) * walker.facing, y: y - drawY }));
  }

  private place(): void {
    const { drawX, drawY, walker } = this.explorer;
    for (const image of this.images) {
      image.setPosition(drawX, drawY).setFlipX(walker.facing < 0);
      image.setOrigin(
        walker.facing < 0 ? 1 - PICTURE.feetX / PICTURE.width : PICTURE.feetX / PICTURE.width,
        PICTURE.feetY / PICTURE.height,
      );
    }
  }

  private paint(): void {
    const amount = this.kit.stage.realityAmount;
    if (amount < 1) this.redraw(this.painted, PAINTED_SUIT);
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
